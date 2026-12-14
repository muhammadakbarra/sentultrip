import { ensureBookingSchema } from "@/lib/bookings";
import { ensureOnce, getPool } from "@/lib/db";

/**
 * Kode voucher / afiliasi.
 * - Pembeli yang memakai kode dapat potongan `discountPercent` dari subtotal.
 * - Pemilik kode (mis. influencer) dapat komisi `commissionPercent` dari total yang DIBAYAR (setelah diskon).
 * Komisi hanya dihitung dari pesanan berstatus "confirmed" (lunas).
 */
export type Coupon = {
  code: string;
  ownerName: string;
  ownerContact: string;
  discountPercent: number;
  commissionPercent: number;
  active: boolean;
  createdAt: string;
};

export type CouponWithStats = Coupon & {
  paidOrders: number;
  pendingOrders: number;
  paidRevenue: number;
  commissionEarned: number;
};

export const COUPON_CODE_RE = /^[A-Z0-9]{3,20}$/;

export function normalizeCouponCode(raw: unknown) {
  return String(raw ?? "").trim().toUpperCase();
}

export function ensureCouponSchema() {
  return ensureOnce("coupons", async (pool) => {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS coupons (
        code TEXT PRIMARY KEY,
        owner_name TEXT NOT NULL DEFAULT '',
        owner_contact TEXT NOT NULL DEFAULT '',
        discount_percent INTEGER NOT NULL DEFAULT 0 CHECK (discount_percent BETWEEN 0 AND 90),
        commission_percent INTEGER NOT NULL DEFAULT 0 CHECK (commission_percent BETWEEN 0 AND 90),
        active BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    // Kode influencer pertama (permintaan 12 Des 2026). ON CONFLICT → tidak menimpa perubahan dari admin.
    await pool.query(`
      INSERT INTO coupons (code, owner_name, discount_percent, commission_percent)
      VALUES ('ALSES101', 'Influencer ALSES101', 5, 15)
      ON CONFLICT (code) DO NOTHING
    `);
  });
}

function rowToCoupon(row: Record<string, unknown>): Coupon {
  return {
    code: String(row.code),
    ownerName: String(row.owner_name ?? ""),
    ownerContact: String(row.owner_contact ?? ""),
    discountPercent: Number(row.discount_percent),
    commissionPercent: Number(row.commission_percent),
    active: Boolean(row.active),
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  };
}

export async function getActiveCoupon(rawCode: unknown): Promise<Coupon | null> {
  const code = normalizeCouponCode(rawCode);
  if (!COUPON_CODE_RE.test(code)) return null;
  await ensureCouponSchema();
  const result = await getPool().query("SELECT * FROM coupons WHERE code = $1 AND active = true", [code]);
  return result.rows[0] ? rowToCoupon(result.rows[0]) : null;
}

export async function listCouponsWithStats(): Promise<CouponWithStats[]> {
  await ensureCouponSchema();
  await ensureBookingSchema(); // pastikan kolom coupon_code di bookings sudah ada

  const result = await getPool().query(`
    SELECT c.*,
      COUNT(b.id) FILTER (WHERE b.status = 'confirmed')::int AS paid_orders,
      COUNT(b.id) FILTER (WHERE b.status = 'pending')::int AS pending_orders,
      COALESCE(SUM(b.total_amount) FILTER (WHERE b.status = 'confirmed'), 0)::bigint AS paid_revenue,
      COALESCE(SUM(b.commission_amount) FILTER (WHERE b.status = 'confirmed'), 0)::bigint AS commission_earned
    FROM coupons c
    LEFT JOIN bookings b ON b.coupon_code = c.code
    GROUP BY c.code
    ORDER BY c.created_at DESC
  `);

  return result.rows.map((row) => ({
    ...rowToCoupon(row),
    paidOrders: Number(row.paid_orders),
    pendingOrders: Number(row.pending_orders),
    paidRevenue: Number(row.paid_revenue),
    commissionEarned: Number(row.commission_earned),
  }));
}

export type UpsertCouponInput = {
  code: string;
  ownerName: string;
  ownerContact: string;
  discountPercent: number;
  commissionPercent: number;
  active: boolean;
};

/** Simpan kode baru, atau perbarui kalau kode sudah ada. */
export async function upsertCoupon(input: UpsertCouponInput): Promise<Coupon> {
  await ensureCouponSchema();
  const result = await getPool().query(
    `
      INSERT INTO coupons (code, owner_name, owner_contact, discount_percent, commission_percent, active, updated_at)
      VALUES ($1, $2, $3, $4, $5, $6, NOW())
      ON CONFLICT (code) DO UPDATE SET
        owner_name = EXCLUDED.owner_name,
        owner_contact = EXCLUDED.owner_contact,
        discount_percent = EXCLUDED.discount_percent,
        commission_percent = EXCLUDED.commission_percent,
        active = EXCLUDED.active,
        updated_at = NOW()
      RETURNING *
    `,
    [input.code, input.ownerName, input.ownerContact, input.discountPercent, input.commissionPercent, input.active],
  );
  return rowToCoupon(result.rows[0]);
}

export async function setCouponActive(code: string, active: boolean): Promise<boolean> {
  await ensureCouponSchema();
  const result = await getPool().query("UPDATE coupons SET active = $2, updated_at = NOW() WHERE code = $1", [code, active]);
  return (result.rowCount ?? 0) > 0;
}
