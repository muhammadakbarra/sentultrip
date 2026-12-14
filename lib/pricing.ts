/**
 * Satu-satunya sumber aturan harga & validasi pemesanan.
 * Dipakai oleh modal BookingFlow (client), halaman checkout, server action, dan webhook.
 * File ini harus tetap "pure" (tanpa import server/DB) supaya aman dipakai di client.
 *
 * Paket per orang — tiered pricing, cap di tier ke-3 (31+ orang):
 *   Dewasa: base - 10.000 per 10 total peserta (maks diskon 30.000)
 *   Anak  : (base - 20.000) dengan step tier yang sama
 * Paket per jeep (offroad): harga flat per jeep, maks 4 peserta per jeep.
 */

export const NASI_LIWET_PRICE = 50000;
export const NASI_LIWET_MIN = 5;
export const JEEP_CAPACITY = 4;
const MAX_TIER = 3;

/** Paket yang titik kumpul pick-up-nya Pawon Sewu Roso (Rp300.000); sisanya Sentul Nirwana (Rp400.000). */
const PAWON_SEWU_ROSO_SLUGS = ["curug-bidadari", "curug-cibingbin", "desa-cisadon", "bukit-daolong", "puncak-langit"];

export type PriceUnit = "orang" | "jeep";

export function getPriceUnit(packageSlug: string): PriceUnit {
  return packageSlug.startsWith("offroad") ? "jeep" : "orang";
}

export function getPickupInfo(packageSlug: string) {
  const nearby = PAWON_SEWU_ROSO_SLUGS.includes(packageSlug);
  return {
    price: nearby ? 300000 : 400000,
    meetingPoint: nearby ? "Pawon Sewu Roso" : "Sentul Nirwana",
  };
}

function tierOf(totalCount: number) {
  return Math.min(Math.floor(Math.max(totalCount - 1, 0) / 10), MAX_TIER);
}

export function getTieredAdultPrice(basePrice: number, totalCount: number): number {
  return basePrice - tierOf(totalCount) * 10000;
}

export function getTieredChildPrice(basePrice: number, totalCount: number): number {
  return basePrice - 20000 - tierOf(totalCount) * 10000;
}

export const PRICE_TIERS = [
  { label: "3–10 orang", discount: 0 },
  { label: "11–20 orang", discount: 10000 },
  { label: "21–30 orang", discount: 20000 },
  { label: "31+ orang", discount: 30000 },
];

export function activeTierIndex(totalCount: number) {
  return tierOf(totalCount);
}

export type BookingCounts = {
  adult: number;
  child: number;
  jeep: number;
  nasiLiwet: number;
  pickup: number;
};

export type QuoteLine = { key: "adult" | "child" | "jeep" | "nasiLiwet" | "pickup"; label: string; quantity: number; unitPrice: number; total: number };

export type Quote = {
  unit: PriceUnit;
  adultPrice: number;
  childPrice: number;
  jeepPrice: number;
  nasiLiwetPrice: number;
  pickupPrice: number;
  lines: QuoteLine[];
  total: number;
};

/** Hitung harga. Tidak memvalidasi — panggil `validateCounts` dulu di server. */
export function computeQuote(packageSlug: string, basePrice: number, counts: BookingCounts): Quote {
  const unit = getPriceUnit(packageSlug);
  const totalPeople = counts.adult + counts.child;
  const adultPrice = unit === "orang" ? getTieredAdultPrice(basePrice, totalPeople) : 0;
  const childPrice = unit === "orang" ? getTieredChildPrice(basePrice, totalPeople) : 0;
  const jeepPrice = unit === "jeep" ? basePrice : 0;
  const pickupPrice = getPickupInfo(packageSlug).price;

  const lines: QuoteLine[] = [];
  const push = (key: QuoteLine["key"], label: string, quantity: number, unitPrice: number) => {
    if (quantity > 0) lines.push({ key, label, quantity, unitPrice, total: quantity * unitPrice });
  };

  if (unit === "jeep") {
    push("jeep", "Jeep", counts.jeep, jeepPrice);
  } else {
    push("adult", "Dewasa", counts.adult, adultPrice);
    push("child", "Anak", counts.child, childPrice);
  }
  push("nasiLiwet", "Nasi Liwet", counts.nasiLiwet, NASI_LIWET_PRICE);
  push("pickup", "Mobil Pick-up", counts.pickup, pickupPrice);

  return {
    unit,
    adultPrice,
    childPrice,
    jeepPrice,
    nasiLiwetPrice: counts.nasiLiwet > 0 ? NASI_LIWET_PRICE : 0,
    pickupPrice: counts.pickup > 0 ? pickupPrice : 0,
    lines,
    total: lines.reduce((sum, line) => sum + line.total, 0),
  };
}

/** Aturan minimum per jenis paket — dipakai juga oleh UI untuk menonaktifkan tombol. */
export function validateCounts(packageSlug: string, counts: BookingCounts): string | null {
  for (const value of Object.values(counts)) {
    if (!Number.isInteger(value) || value < 0) return "Jumlah peserta atau tambahan tidak valid.";
  }

  if (getPriceUnit(packageSlug) === "jeep") {
    if (counts.jeep < 1) return "Pilih minimal 1 jeep.";
    if (counts.jeep > 20) return "Maksimal 20 jeep per pemesanan.";
    if (counts.adult < 1) return "Minimal 1 peserta dewasa.";
    if (counts.adult + counts.child > counts.jeep * JEEP_CAPACITY) {
      return `Maksimal ${JEEP_CAPACITY} peserta per jeep. Tambah jumlah jeep.`;
    }
  } else {
    if (counts.jeep !== 0) return "Paket ini tidak menggunakan jeep.";
    if (counts.adult < 3) return "Minimum pemesanan 3 orang dewasa.";
    if (counts.adult > 300) return "Jumlah peserta dewasa maksimal 300 orang.";
    if (counts.child > 300) return "Jumlah anak maksimal 300 orang.";
  }

  if (counts.nasiLiwet > 0 && counts.nasiLiwet < NASI_LIWET_MIN) return `Nasi liwet minimal ${NASI_LIWET_MIN} porsi.`;
  if (counts.nasiLiwet > 500) return "Jumlah nasi liwet tidak valid.";
  if (counts.pickup > 30) return "Jumlah mobil pick-up tidak valid.";
  return null;
}

/**
 * Terapkan voucher. Diskon dihitung dari subtotal; komisi pemilik kode dari total yang dibayar (setelah diskon).
 * Dibulatkan ke rupiah terdekat.
 */
export function applyCoupon(subtotal: number, coupon: { discountPercent: number; commissionPercent: number } | null) {
  const discount = coupon ? Math.round((subtotal * coupon.discountPercent) / 100) : 0;
  const total = subtotal - discount;
  const commission = coupon ? Math.round((total * coupon.commissionPercent) / 100) : 0;
  return { subtotal, discount, total, commission };
}

/** Tanggal (YYYY-MM-DD) dalam zona WIB, digeser `offsetDays` hari. */
export function wibDate(offsetDays = 0, now = new Date()): string {
  const shifted = new Date(now.getTime() + offsetDays * 86400000);
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(shifted);
}

/** Tanggal trip paling cepat: besok (WIB). */
export function minBookingDate(now = new Date()): string {
  return wibDate(1, now);
}

export function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
}
