import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { getPackageDetail } from "@/data/packageDetails";
import { createTripCode, getBookingByCode } from "@/lib/bookings";
import { getBankAccount } from "@/lib/bank-account";
import { computeQuote, formatRupiah as formatPrice, minBookingDate, validateCounts } from "@/lib/pricing";
import { waLink } from "@/lib/whatsapp";
import CheckoutForm from "./CheckoutForm";
import AdsConversion from "./AdsConversion";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
};

function formatDisplayDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
}

const s: Record<string, React.CSSProperties> = {
  wrap: { width: "100%", maxWidth: 520, display: "flex", flexDirection: "column", gap: 16 },
  card: { background: "#fff", border: "1px solid #e2e8e5", borderRadius: 24, boxShadow: "0 8px 30px rgba(15,23,42,0.07)", padding: "24px 28px" },
  header: { textAlign: "center" },
  icon: { width: 64, height: 64, display: "inline-flex", alignItems: "center", justifyContent: "center", borderRadius: 20, background: "#dcfce7", color: "#166534", fontSize: 30, fontWeight: 900, marginBottom: 16 },
  h1: { fontSize: 22, fontWeight: 900, color: "#111827", letterSpacing: "-0.03em", marginTop: 0 },
  subtext: { marginTop: 8, color: "#64748b", fontSize: 14, lineHeight: 1.6 },
  badge: { display: "inline-block", marginTop: 10, padding: "4px 14px", borderRadius: 99, background: "#f0f7ee", color: "#166534", fontSize: 13, fontWeight: 700 },
  label: { fontSize: 11, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 6 },
  desc: { fontSize: 14, color: "#64748b", margin: "0 0 16px", lineHeight: 1.6 },
  detailRow: { display: "flex", justifyContent: "space-between", gap: 12, padding: "10px 0", borderBottom: "1px solid #f1f5f9", fontSize: 14 },
  bankBox: { background: "#f8faf9", border: "1px solid #e2e8e5", borderRadius: 16, overflow: "hidden", marginBottom: 16 },
  bankRow: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "12px 16px", borderBottom: "1px solid #e2e8e5" },
  bankRowLast: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "12px 16px" },
  bankLabel: { fontSize: 13, color: "#64748b", fontWeight: 600 },
  bankValue: { fontSize: 14, fontWeight: 800, color: "#111827", textAlign: "right" },
  bankNumber: { fontSize: 20, fontWeight: 900, color: "#166534", letterSpacing: "0.06em", textAlign: "right" },
  totalBox: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "14px 16px", background: "#0f172a", borderRadius: 14 },
  totalLabel: { fontSize: 13, color: "#94a3b8", fontWeight: 700 },
  totalValue: { fontSize: 22, fontWeight: 900, color: "#4ade80", letterSpacing: "-0.03em" },
  waBtn: { display: "block", width: "100%", padding: "14px", borderRadius: 14, background: "#166534", color: "#fff", fontSize: 15, fontWeight: 800, textAlign: "center", textDecoration: "none" },
  backLink: { textAlign: "center", fontSize: 14, color: "#64748b", textDecoration: "none", fontWeight: 600, paddingBlock: 8 },
};

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      <main className="checkout-page success">
        <div style={s.wrap}>
          {children}
          <Link href="/" style={s.backLink}>← Kembali ke Beranda</Link>
        </div>
      </main>
      <Footer />
    </>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div style={s.detailRow}>
      <span style={{ color: "#64748b" }}>{label}</span>
      <strong style={{ textAlign: "right", maxWidth: "60%" }}>{value}</strong>
    </div>
  );
}

function param(params: Record<string, string | string[] | undefined>, key: string) {
  const value = params[key];
  return typeof value === "string" ? value : "";
}

/** Angka bulat ≥ 0 dari query; selain itu NaN (akan ditolak validateCounts). */
function intParam(params: Record<string, string | string[] | undefined>, key: string) {
  const raw = param(params, key);
  if (raw === "") return 0;
  return /^\d{1,4}$/.test(raw) ? Number(raw) : Number.NaN;
}

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const order = param(params, "order");
  const success = param(params, "success");
  const payment = param(params, "payment");

  if (order) return <OrderPage code={order} />;

  // ── Halaman terima kasih payment gateway (DOKU / Midtrans) ────────────────
  if (success && (payment === "midtrans" || payment === "doku")) {
    const chatWaLink = waLink(`Halo SentulTrip! Saya baru saja melakukan pembayaran dengan kode referensi ${success}. Mohon konfirmasinya 🙏`);
    return (
      <Shell>
        <div style={{ ...s.card, ...s.header }}>
          <div style={s.icon}>✓</div>
          <h1 style={s.h1}>Pembayaran Sedang Diproses</h1>
          <p style={s.subtext}>
            Status pembayaran akan dikonfirmasi otomatis. Kami akan menghubungi Anda melalui WhatsApp.
          </p>
          <p style={s.badge}>Kode Referensi: {success}</p>
        </div>
        <div style={s.card}>
          <p style={s.desc}>Untuk follow-up lebih cepat atau jika ada pertanyaan, silakan chat kami via WhatsApp.</p>
          <a href={chatWaLink} target="_blank" rel="noopener noreferrer" style={s.waBtn}>Chat Kami Sekarang</a>
        </div>
      </Shell>
    );
  }

  // Link lama (sebelum perubahan alur) — arahkan ke format baru / buang data pribadi dari URL.
  if (success) redirect(`/checkout?order=${encodeURIComponent(success)}`);
  if (param(params, "pending")) redirect("/");

  // ── Form checkout ─────────────────────────────────────────────────────────
  const packageSlug = param(params, "package");
  const startDate = param(params, "startDate");
  const detail = getPackageDetail(packageSlug);
  if (!detail || !/^\d{4}-\d{2}-\d{2}$/.test(startDate)) redirect("/");

  const counts = {
    adult: intParam(params, "adult"),
    child: intParam(params, "child"),
    jeep: intParam(params, "jeep"),
    nasiLiwet: intParam(params, "nasiLiwet"),
    pickup: intParam(params, "pickup"),
  };
  if (validateCounts(detail.slug, counts) || startDate < minBookingDate()) redirect(`/paket/${detail.slug}`);

  const quote = computeQuote(detail.slug, detail.price, counts);
  const displayStartDate = formatDisplayDate(startDate);

  return (
    <>
      <Navbar />
      <main className="checkout-page">
        <div className="checkout-header">
          <p className="checkout-kicker">Pemesanan</p>
          <h1>Lengkapi Data Booking</h1>
        </div>
        <div className="checkout-container">
          <section className="checkout-form-section">
            <CheckoutForm
              packageSlug={detail.slug}
              startDate={startDate}
              adultCount={counts.adult}
              childCount={counts.child}
              jeepCount={counts.jeep}
              nasiLiwetCount={counts.nasiLiwet}
              pickupCount={counts.pickup}
              subtotal={quote.total}
            />
          </section>

          <aside className="tour-details-card">
            <p className="checkout-kicker">Detail Perjalanan</p>
            <h2>{detail.name}</h2>
            <DetailRow label="Kode Trip" value={createTripCode(detail.slug)} />
            <DetailRow label="Tanggal" value={displayStartDate} />
            <DetailRow label="Peserta" value={`${counts.adult} dewasa${counts.child > 0 ? `, ${counts.child} anak` : ""}`} />

            {quote.lines.map((line) => (
              <div className="tour-price-line" key={line.key}>
                <span>{line.label} × {line.quantity}</span>
                <strong>{formatPrice(line.total)}</strong>
              </div>
            ))}
            <div className="tour-total-line">
              <span>Total</span>
              <strong>{formatPrice(quote.total)}</strong>
            </div>
          </aside>
        </div>
      </main>
      <Footer />
    </>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="tour-detail-row">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

// ── Halaman pesanan transfer bank: instruksi bayar + konfirmasi WA ──────────
async function OrderPage({ code }: { code: string }) {
  const booking = /^[A-Z0-9-]{4,40}$/.test(code) ? await getBookingByCode(code) : null;

  if (!booking) {
    return (
      <Shell>
        <div style={{ ...s.card, ...s.header }}>
          <h1 style={s.h1}>Pesanan tidak ditemukan</h1>
          <p style={s.subtext}>Periksa kembali link atau kode pemesanan Anda, atau hubungi admin via WhatsApp.</p>
          <a href={waLink(`Halo SentulTrip, saya ingin menanyakan pesanan dengan kode ${code}.`)} target="_blank" rel="noopener noreferrer" style={{ ...s.waBtn, marginTop: 16 }}>
            Hubungi Admin
          </a>
        </div>
      </Shell>
    );
  }

  const bankAccount = booking.status === "pending" ? await getBankAccount() : null;
  const total = formatPrice(booking.totalAmount);
  const tripDate = formatDisplayDate(booking.startDate);
  const confirmWa = waLink(
    `Halo SentulTrip, saya ${booking.firstName} sudah transfer ${total} untuk kode pemesanan ${booking.bookingCode} (${booking.packageName}, ${tripDate}). Berikut bukti transfernya.`,
  );

  const heading =
    booking.status === "confirmed"
      ? { icon: "✓", title: "Pembayaran Terkonfirmasi", text: "Pesanan Anda sudah dikonfirmasi admin. Sampai jumpa di Sentul!" }
      : booking.status === "cancelled"
        ? { icon: "✕", title: "Pesanan Dibatalkan", text: "Pesanan ini sudah dibatalkan. Hubungi admin jika ada pertanyaan." }
        : { icon: "📋", title: "Pesanan Diterima — Selesaikan Pembayaran", text: "Transfer sesuai total di bawah, lalu kirim bukti transfer via WhatsApp agar admin bisa mengonfirmasi." };

  return (
    <Shell>
      {booking.status === "pending" && (
        <AdsConversion transactionId={booking.bookingCode} value={booking.totalAmount} />
      )}

      <div style={{ ...s.card, ...s.header }}>
        <div style={s.icon}>{heading.icon}</div>
        <h1 style={s.h1}>{heading.title}</h1>
        <p style={s.subtext}>{heading.text}</p>
        <p style={s.badge}>Kode Pemesanan: {booking.bookingCode}</p>
      </div>

      <div style={s.card}>
        <p style={s.label}>Detail Perjalanan</p>
        <Row label="Paket" value={booking.packageName} />
        <Row label="Tanggal" value={tripDate} />
        <Row label="Peserta" value={`${booking.adultCount} Dewasa${booking.childCount > 0 ? `, ${booking.childCount} Anak` : ""}`} />
        {booking.jeepCount > 0 && <Row label="Jeep" value={`${booking.jeepCount} unit`} />}
        {booking.nasiLiwetCount > 0 && <Row label="Nasi Liwet" value={`${booking.nasiLiwetCount} porsi`} />}
        {booking.pickupCount > 0 && <Row label="Mobil Pick-up" value={`${booking.pickupCount} mobil`} />}
        <Row label="Pemesan" value={booking.firstName} />
        {booking.couponCode && (
          <>
            <Row label="Subtotal" value={formatPrice(booking.subtotalAmount)} />
            <Row label={`Voucher ${booking.couponCode}`} value={<span style={{ color: "#166534" }}>−{formatPrice(booking.discountAmount)}</span>} />
          </>
        )}
        <Row label="Total" value={total} />
      </div>

      {booking.status === "pending" && (
        <>
          <div style={s.card}>
            <p style={s.label}>Transfer ke Rekening</p>
            {bankAccount ? (
              <div style={s.bankBox}>
                <div style={s.bankRow}>
                  <span style={s.bankLabel}>Bank</span>
                  <strong style={s.bankValue}>{bankAccount.bankName}</strong>
                </div>
                <div style={s.bankRow}>
                  <span style={s.bankLabel}>No. Rekening</span>
                  <strong style={s.bankNumber}>{bankAccount.accountNumber}</strong>
                </div>
                <div style={s.bankRowLast}>
                  <span style={s.bankLabel}>Atas Nama</span>
                  <strong style={s.bankValue}>{bankAccount.accountHolder}</strong>
                </div>
              </div>
            ) : (
              <div style={{ ...s.bankBox, padding: 16, color: "#64748b", fontSize: 14 }}>
                Info rekening belum tersedia. Hubungi admin SentulTrip via WhatsApp.
              </div>
            )}
            <div style={s.totalBox}>
              <span style={s.totalLabel}>Total yang harus ditransfer</span>
              <strong style={s.totalValue}>{total}</strong>
            </div>
          </div>

          <div style={s.card}>
            <p style={s.label}>Konfirmasi Pembayaran</p>
            <p style={s.desc}>
              Setelah transfer, kirim bukti transfer lewat tombol di bawah. Simpan kode pemesanan
              <strong> {booking.bookingCode}</strong> — halaman ini bisa dibuka lagi dari link yang sama.
            </p>
            <a href={confirmWa} target="_blank" rel="noopener noreferrer" style={s.waBtn}>
              Kirim Bukti Transfer via WhatsApp
            </a>
          </div>
        </>
      )}
    </Shell>
  );
}

