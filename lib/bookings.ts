import { randomInt } from "crypto";
import { ensureOnce, getPool } from "@/lib/db";

export type BookingStatus = "pending" | "confirmed" | "cancelled";
export const BOOKING_STATUSES: BookingStatus[] = ["pending", "confirmed", "cancelled"];

export type Booking = {
  id: number;
  bookingCode: string;
  packageSlug: string;
  packageName: string;
  tripCode: string;
  startDate: string;
  endDate: string;
  adultCount: number;
  childCount: number;
  adultPrice: number;
  childPrice: number;
  jeepCount: number;
  jeepPrice: number;
  nasiLiwetCount: number;
  nasiLiwetPrice: number;
  pickupCount: number;
  pickupPrice: number;
  /** Total sebelum diskon voucher. */
  subtotalAmount: number;
  discountAmount: number;
  /** Total yang dibayar customer (setelah diskon). */
  totalAmount: number;
  couponCode: string;
  /** Komisi untuk pemilik kode voucher. */
  commissionAmount: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  country: string;
  paymentMethod: string;
  status: BookingStatus;
  createdAt: string;
};

export type CreateBookingInput = Omit<Booking, "id" | "bookingCode" | "status" | "createdAt">;

export function createTripCode(packageSlug: string) {
  return `ST-${packageSlug.replace(/[^a-z0-9]/gi, "").slice(0, 6).toUpperCase()}`;
}

// Tanpa huruf/angka yang mirip (0/O, 1/I/L) supaya mudah dibaca saat konfirmasi via WA.
const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

/** Kode booking acak (±40 bit) — tidak bisa ditebak dan tidak bentrok walau dua pesanan di milidetik yang sama. */
export function createBookingCode() {
  let code = "";
  for (let i = 0; i < 8; i += 1) code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return `STB-${code}`;
}

export function ensureBookingSchema() {
  return ensureOnce("bookings", async (pool) => {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS bookings (
        id SERIAL PRIMARY KEY,
        booking_code TEXT UNIQUE NOT NULL,
        package_slug TEXT NOT NULL,
        package_name TEXT NOT NULL,
        trip_code TEXT NOT NULL,
        start_date DATE NOT NULL,
        end_date DATE NOT NULL,
        adult_count INTEGER NOT NULL DEFAULT 0,
        child_count INTEGER NOT NULL DEFAULT 0,
        adult_price INTEGER NOT NULL DEFAULT 0,
        child_price INTEGER NOT NULL DEFAULT 0,
        total_amount INTEGER NOT NULL DEFAULT 0,
        first_name TEXT NOT NULL,
        last_name TEXT NOT NULL DEFAULT '',
        email TEXT NOT NULL,
        phone TEXT NOT NULL DEFAULT '',
        address TEXT NOT NULL,
        city TEXT NOT NULL,
        country TEXT NOT NULL,
        payment_method TEXT NOT NULL DEFAULT 'bank_transfer',
        status TEXT NOT NULL DEFAULT 'pending',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await pool.query(`
      ALTER TABLE bookings
        ADD COLUMN IF NOT EXISTS phone TEXT NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS nasi_liwet_count INTEGER NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS nasi_liwet_price INTEGER NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS pickup_count INTEGER NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS pickup_price INTEGER NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS jeep_count INTEGER NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS jeep_price INTEGER NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS subtotal_amount INTEGER NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS discount_amount INTEGER NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS coupon_code TEXT NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS commission_amount INTEGER NOT NULL DEFAULT 0,
        ALTER COLUMN last_name SET DEFAULT ''
    `);
    await pool.query("CREATE INDEX IF NOT EXISTS bookings_created_at_idx ON bookings (created_at DESC)");
    await pool.query("CREATE INDEX IF NOT EXISTS bookings_trip_code_idx ON bookings (trip_code)");
    await pool.query("CREATE INDEX IF NOT EXISTS bookings_coupon_code_idx ON bookings (coupon_code) WHERE coupon_code <> ''");
  });
}

function toWibDate(value: unknown): string {
  if (!value) return "";
  const d = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(d.getTime())) return String(value);
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(d);
}

function rowToBooking(row: Record<string, unknown>): Booking {
  return {
    id: Number(row.id),
    bookingCode: String(row.booking_code),
    packageSlug: String(row.package_slug),
    packageName: String(row.package_name),
    tripCode: String(row.trip_code),
    startDate: toWibDate(row.start_date),
    endDate: toWibDate(row.end_date),
    adultCount: Number(row.adult_count),
    childCount: Number(row.child_count),
    adultPrice: Number(row.adult_price),
    childPrice: Number(row.child_price),
    jeepCount: Number(row.jeep_count ?? 0),
    jeepPrice: Number(row.jeep_price ?? 0),
    nasiLiwetCount: Number(row.nasi_liwet_count ?? 0),
    nasiLiwetPrice: Number(row.nasi_liwet_price ?? 0),
    pickupCount: Number(row.pickup_count ?? 0),
    pickupPrice: Number(row.pickup_price ?? 0),
    subtotalAmount: Number(row.subtotal_amount) || Number(row.total_amount),
    discountAmount: Number(row.discount_amount ?? 0),
    totalAmount: Number(row.total_amount),
    couponCode: String(row.coupon_code ?? ""),
    commissionAmount: Number(row.commission_amount ?? 0),
    firstName: String(row.first_name),
    lastName: String(row.last_name),
    email: String(row.email),
    phone: String(row.phone),
    address: String(row.address),
    city: String(row.city),
    country: String(row.country),
    paymentMethod: String(row.payment_method),
    status: String(row.status) as BookingStatus,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  };
}

export async function createBooking(input: CreateBookingInput) {
  await ensureBookingSchema();

  const columns = [
    "booking_code", "package_slug", "package_name", "trip_code", "start_date", "end_date",
    "adult_count", "child_count", "adult_price", "child_price", "jeep_count", "jeep_price",
    "nasi_liwet_count", "nasi_liwet_price", "pickup_count", "pickup_price",
    "subtotal_amount", "discount_amount", "total_amount", "coupon_code", "commission_amount",
    "first_name", "last_name", "email", "phone", "address", "city", "country", "payment_method",
  ];
  const values = [
    createBookingCode(), input.packageSlug, input.packageName, input.tripCode, input.startDate, input.endDate,
    input.adultCount, input.childCount, input.adultPrice, input.childPrice, input.jeepCount, input.jeepPrice,
    input.nasiLiwetCount, input.nasiLiwetPrice, input.pickupCount, input.pickupPrice,
    input.subtotalAmount, input.discountAmount, input.totalAmount, input.couponCode, input.commissionAmount,
    input.firstName, input.lastName, input.email, input.phone, input.address, input.city, input.country, input.paymentMethod,
  ];
  const placeholders = values.map((_, i) => `$${i + 1}`).join(", ");

  const result = await getPool().query(
    `INSERT INTO bookings (${columns.join(", ")}) VALUES (${placeholders}) RETURNING *`,
    values,
  );
  return rowToBooking(result.rows[0]);
}

/** Return true kalau baris ada dan ter-update. */
export async function updateBookingStatus(id: number, status: BookingStatus): Promise<boolean> {
  await ensureBookingSchema();
  const result = await getPool().query("UPDATE bookings SET status = $1 WHERE id = $2", [status, id]);
  return (result.rowCount ?? 0) > 0;
}

export async function getBookingByCode(bookingCode: string): Promise<Booking | null> {
  await ensureBookingSchema();
  const result = await getPool().query("SELECT * FROM bookings WHERE booking_code = $1", [bookingCode]);
  return result.rows[0] ? rowToBooking(result.rows[0]) : null;
}

export async function getBookingByTripCode(tripCode: string): Promise<Booking | null> {
  await ensureBookingSchema();
  const result = await getPool().query("SELECT * FROM bookings WHERE trip_code = $1 LIMIT 1", [tripCode]);
  return result.rows[0] ? rowToBooking(result.rows[0]) : null;
}

export type ListBookingsOptions = {
  status?: BookingStatus;
  q?: string;
  page?: number;
  pageSize?: number;
};

export async function listBookings({ status, q, page = 1, pageSize = 50 }: ListBookingsOptions = {}) {
  await ensureBookingSchema();
  const where: string[] = [];
  const params: unknown[] = [];

  if (status) {
    params.push(status);
    where.push(`status = $${params.length}`);
  }
  if (q) {
    params.push(`%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
    const p = `$${params.length}`;
    where.push(`(booking_code ILIKE ${p} OR first_name ILIKE ${p} OR email ILIKE ${p} OR phone ILIKE ${p} OR package_name ILIKE ${p} OR coupon_code ILIKE ${p})`);
  }

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const safePageSize = Math.min(Math.max(pageSize, 1), 200);
  const safePage = Math.max(page, 1);

  const [rows, count] = await Promise.all([
    getPool().query(
      `SELECT * FROM bookings ${whereSql} ORDER BY created_at DESC LIMIT ${safePageSize} OFFSET ${(safePage - 1) * safePageSize}`,
      params,
    ),
    getPool().query(`SELECT COUNT(*)::int AS total FROM bookings ${whereSql}`, params),
  ]);

  return {
    bookings: rows.rows.map(rowToBooking),
    total: Number(count.rows[0]?.total ?? 0),
    page: safePage,
    pageSize: safePageSize,
  };
}
