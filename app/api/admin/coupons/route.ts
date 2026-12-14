import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { COUPON_CODE_RE, listCouponsWithStats, normalizeCouponCode, setCouponActive, upsertCoupon } from "@/lib/coupons";

function percent(value: unknown) {
  const n = Number(value);
  return Number.isInteger(n) && n >= 0 && n <= 90 ? n : null;
}

function failure(error: unknown, fallback: string) {
  return NextResponse.json({ error: error instanceof Error ? error.message : fallback }, { status: 500 });
}

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Tidak diizinkan" }, { status: 401 });

  try {
    return NextResponse.json({ coupons: await listCouponsWithStats() });
  } catch (error) {
    return failure(error, "Gagal memuat voucher.");
  }
}

// Tambah kode baru atau perbarui kode yang sudah ada.
export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Tidak diizinkan" }, { status: 401 });

  try {
    const body = await request.json();
    const code = normalizeCouponCode(body.code);
    const discountPercent = percent(body.discountPercent);
    const commissionPercent = percent(body.commissionPercent);
    const ownerName = String(body.ownerName ?? "").trim().slice(0, 100);
    const ownerContact = String(body.ownerContact ?? "").trim().slice(0, 100);

    if (!COUPON_CODE_RE.test(code)) {
      return NextResponse.json({ error: "Kode harus 3–20 karakter, hanya huruf dan angka (tanpa spasi)." }, { status: 400 });
    }
    if (discountPercent === null || commissionPercent === null) {
      return NextResponse.json({ error: "Diskon dan komisi harus angka bulat 0–90 (%)." }, { status: 400 });
    }
    if (!ownerName) {
      return NextResponse.json({ error: "Nama pemilik kode wajib diisi." }, { status: 400 });
    }

    const coupon = await upsertCoupon({
      code,
      ownerName,
      ownerContact,
      discountPercent,
      commissionPercent,
      active: body.active !== false,
    });
    return NextResponse.json({ coupon });
  } catch (error) {
    return failure(error, "Gagal menyimpan voucher.");
  }
}

// Aktif / nonaktifkan kode.
export async function PATCH(request: Request) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Tidak diizinkan" }, { status: 401 });

  try {
    const body = await request.json();
    const code = normalizeCouponCode(body.code);
    if (!COUPON_CODE_RE.test(code) || typeof body.active !== "boolean") {
      return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
    }
    const updated = await setCouponActive(code, body.active);
    if (!updated) return NextResponse.json({ error: "Voucher tidak ditemukan." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return failure(error, "Gagal mengubah status voucher.");
  }
}
