"use server";

import { redirect } from "next/navigation";
import { createBooking, createTripCode } from "@/lib/bookings";
import { getPackageDetail } from "@/data/packageDetails";
import { getWaSettings } from "@/lib/wa-settings";
import { sendFonnteMessage, buildBookingNotifMessage } from "@/lib/fonnte";
import { applyCoupon, computeQuote, minBookingDate, validateCounts, wibDate } from "@/lib/pricing";
import { getActiveCoupon, normalizeCouponCode } from "@/lib/coupons";
import { createSnapToken } from "@/lib/midtrans";
import { createDokuPayment } from "@/lib/doku";

type CheckoutState = { error?: string };
export type CouponCheck = { ok: boolean; code?: string; discountPercent?: number; error?: string };
export type MidtransState = { error?: string; snapToken?: string; orderId?: string };
export type DokuState = { error?: string; paymentUrl?: string; invoiceNumber?: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function text(formData: FormData, key: string, maxLength: number, label: string) {
  const value = String(formData.get(key) || "").trim();
  if (!value) throw new Error("Mohon lengkapi semua data pemesan.");
  if (value.length > maxLength) throw new Error(`${label} terlalu panjang.`);
  return value;
}

/** Angka bulat ≥ 0. String kosong → 0. Selain itu (desimal, huruf, negatif) ditolak. */
function count(formData: FormData, key: string) {
  const raw = String(formData.get(key) ?? "").trim();
  if (raw === "") return 0;
  if (!/^\d{1,4}$/.test(raw)) throw new Error("Jumlah peserta atau tambahan tidak valid.");
  return Number(raw);
}

async function validateBookingForm(formData: FormData) {
  const packageSlug = text(formData, "packageSlug", 100, "Paket");
  const detail = getPackageDetail(packageSlug);
  if (!detail) throw new Error("Paket tidak ditemukan.");

  const startDate = text(formData, "startDate", 10, "Tanggal");
  if (!DATE_RE.test(startDate) || Number.isNaN(Date.parse(startDate))) throw new Error("Format tanggal tidak valid.");
  if (startDate < minBookingDate()) throw new Error("Tanggal trip paling cepat besok.");
  if (startDate > wibDate(730)) throw new Error("Tanggal trip maksimal 2 tahun ke depan.");

  const counts = {
    adult: count(formData, "adultCount"),
    child: count(formData, "childCount"),
    jeep: count(formData, "jeepCount"),
    nasiLiwet: count(formData, "nasiLiwetCount"),
    pickup: count(formData, "pickupCount"),
  };
  const countError = validateCounts(packageSlug, counts);
  if (countError) throw new Error(countError);

  const fullName = text(formData, "fullName", 100, "Nama");
  const email = text(formData, "email", 254, "Email");
  if (!EMAIL_RE.test(email)) throw new Error("Format email tidak valid.");
  const phone = text(formData, "phone", 20, "Nomor HP");
  const phoneDigits = phone.replace(/\D/g, "");
  if (phoneDigits.length < 10 || phoneDigits.length > 13) throw new Error("Nomor HP harus terdiri dari 10–13 digit.");
  const city = text(formData, "city", 100, "Kota");

  if (formData.get("acceptedTerms") !== "on") throw new Error("Mohon setujui syarat & ketentuan dan kebijakan privasi.");

  const quote = computeQuote(packageSlug, detail.price, counts);

  // Voucher opsional. Kalau diisi tapi tidak berlaku → tolak, jangan diam-diam diabaikan.
  const couponCode = normalizeCouponCode(formData.get("couponCode"));
  const coupon = couponCode ? await getActiveCoupon(couponCode) : null;
  if (couponCode && !coupon) throw new Error(`Kode voucher "${couponCode}" tidak valid atau sudah tidak berlaku.`);
  const pricing = applyCoupon(quote.total, coupon);

  return { packageSlug, detail, startDate, counts, fullName, email, phone: phoneDigits, city, quote, coupon, pricing };
}

type ValidBooking = Awaited<ReturnType<typeof validateBookingForm>>;

function bookingRow(b: ValidBooking, tripCode: string, paymentMethod: string) {
  return {
    packageSlug: b.packageSlug,
    packageName: b.detail.name,
    tripCode,
    startDate: b.startDate,
    endDate: b.startDate,
    adultCount: b.counts.adult,
    childCount: b.counts.child,
    adultPrice: b.quote.adultPrice,
    childPrice: b.quote.childPrice,
    jeepCount: b.counts.jeep,
    jeepPrice: b.quote.jeepPrice,
    nasiLiwetCount: b.counts.nasiLiwet,
    nasiLiwetPrice: b.quote.nasiLiwetPrice,
    pickupCount: b.counts.pickup,
    pickupPrice: b.quote.pickupPrice,
    subtotalAmount: b.pricing.subtotal,
    discountAmount: b.pricing.discount,
    totalAmount: b.pricing.total,
    couponCode: b.coupon?.code ?? "",
    commissionAmount: b.pricing.commission,
    firstName: b.fullName,
    lastName: "",
    email: b.email,
    phone: b.phone,
    address: "",
    city: b.city,
    country: "Indonesia",
    paymentMethod,
  };
}

function lineItems(b: ValidBooking) {
  // Dengan voucher, kirim satu baris total supaya jumlah item = gross amount (gateway tidak semua terima harga negatif).
  if (b.pricing.discount > 0) {
    return [{ id: "ORDER", name: `${b.detail.name} (voucher ${b.coupon!.code})`.slice(0, 50), price: b.pricing.total, quantity: 1 }];
  }
  return b.quote.lines.map((line) => ({
    id: line.key.toUpperCase(),
    name: line.key === "adult" || line.key === "child" || line.key === "jeep" ? `${line.label} – ${b.detail.name}` : line.label,
    price: line.unitPrice,
    quantity: line.quantity,
  }));
}

async function notifyAdmin(booking: Parameters<typeof buildBookingNotifMessage>[0], note: string) {
  try {
    const waSettings = await getWaSettings();
    if (waSettings?.autoNotify && waSettings.fonnteToken && waSettings.targetNumber) {
      await sendFonnteMessage(waSettings.fonnteToken, waSettings.targetNumber, buildBookingNotifMessage(booking, note));
    }
  } catch {
    // Gagal notif WA tidak boleh membatalkan booking
  }
}

// Cek kode voucher dari form checkout (untuk preview diskon). Validasi final tetap di validateBookingForm.
export async function checkCouponAction(rawCode: string): Promise<CouponCheck> {
  const code = normalizeCouponCode(rawCode);
  if (!code) return { ok: false, error: "Masukkan kode voucher." };
  try {
    const coupon = await getActiveCoupon(code);
    if (!coupon) return { ok: false, error: "Kode voucher tidak valid atau sudah tidak berlaku." };
    return { ok: true, code: coupon.code, discountPercent: coupon.discountPercent };
  } catch {
    return { ok: false, error: "Gagal memeriksa voucher. Coba lagi." };
  }
}

// Transfer bank: simpan booking (pending) saat itu juga, lalu arahkan ke halaman instruksi pembayaran.
// Data pribadi tidak pernah masuk ke URL — halaman berikutnya hanya membawa kode booking acak.
export async function confirmBookingAction(_state: CheckoutState, formData: FormData): Promise<CheckoutState> {
  let bookingCode = "";

  try {
    const valid = await validateBookingForm(formData);
    const booking = await createBooking(bookingRow(valid, createTripCode(valid.packageSlug), "bank_transfer"));
    bookingCode = booking.bookingCode;
    await notifyAdmin(booking, "Menunggu transfer dari customer.");
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Gagal memproses pesanan." };
  }

  redirect(`/checkout?order=${bookingCode}`);
}

// Payment gateway belum diverifikasi merchant → dimatikan di server, bukan hanya disembunyikan di UI.
// Aktifkan dengan DOKU_ENABLED=true / MIDTRANS_ENABLED=true setelah siap.
const GATEWAY_OFF = "Metode pembayaran ini belum tersedia. Silakan pilih Transfer Bank.";

export async function createMidtransAction(_state: MidtransState, formData: FormData): Promise<MidtransState> {
  if (process.env.MIDTRANS_ENABLED !== "true") return { error: GATEWAY_OFF };

  try {
    const valid = await validateBookingForm(formData);
    const orderId = `MT-${valid.packageSlug.replace(/[^a-z0-9]/gi, "").slice(0, 8).toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;

    // Data booking dititipkan di custom_field1 untuk dipakai webhook
    const bookingPayload = JSON.stringify({
      ps: valid.packageSlug, sd: valid.startDate,
      a: valid.counts.adult, c: valid.counts.child, j: valid.counts.jeep, nl: valid.counts.nasiLiwet, pu: valid.counts.pickup,
      fn: valid.fullName, ph: valid.phone, em: valid.email, ci: valid.city,
      cp: valid.coupon?.code ?? "", dp: valid.coupon?.discountPercent ?? 0, cm: valid.coupon?.commissionPercent ?? 0,
    });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://sentultrip.id";
    const result = await createSnapToken({
      transaction_details: { order_id: orderId, gross_amount: valid.pricing.total },
      customer_details: { first_name: valid.fullName, email: valid.email, phone: valid.phone },
      item_details: lineItems(valid),
      custom_field1: bookingPayload,
      callbacks: { finish: `${appUrl}/checkout/midtrans-finish` },
    });

    return { snapToken: result.token, orderId };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Gagal membuat transaksi." };
  }
}

// DOKU tidak punya field titipan, jadi booking dibuat di depan (pending) dan webhook hanya mengonfirmasi.
export async function createDokuAction(_state: DokuState, formData: FormData): Promise<DokuState> {
  if (process.env.DOKU_ENABLED !== "true") return { error: GATEWAY_OFF };

  try {
    const valid = await validateBookingForm(formData);
    const invoiceNumber = `DOKU-${valid.packageSlug.replace(/[^a-z0-9]/gi, "").slice(0, 8).toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;

    await createBooking(bookingRow(valid, invoiceNumber, "doku"));

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://sentultrip.id";
    const result = await createDokuPayment({
      invoiceNumber,
      amount: valid.pricing.total,
      lineItems: lineItems(valid).map(({ name, price, quantity }) => ({ name, price, quantity })),
      customer: { name: valid.fullName, email: valid.email, phone: valid.phone, country: "ID" },
      callbackUrl: `${appUrl}/checkout/doku-finish?inv=${encodeURIComponent(invoiceNumber)}`,
      callbackUrlCancel: `${appUrl}/checkout/doku-finish?inv=${encodeURIComponent(invoiceNumber)}&cancelled=1`,
    });

    return { paymentUrl: result.paymentUrl, invoiceNumber };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Gagal membuat transaksi." };
  }
}
