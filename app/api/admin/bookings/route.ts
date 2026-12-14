import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { BOOKING_STATUSES, listBookings, updateBookingStatus, type BookingStatus } from "@/lib/bookings";

function isStatus(value: unknown): value is BookingStatus {
  return typeof value === "string" && (BOOKING_STATUSES as string[]).includes(value);
}

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Tidak diizinkan" }, { status: 401 });

  try {
    const url = new URL(request.url);
    const status = url.searchParams.get("status");
    const q = (url.searchParams.get("q") ?? "").trim().slice(0, 100);
    const page = Number(url.searchParams.get("page") ?? 1);
    const result = await listBookings({
      status: isStatus(status) ? status : undefined,
      q: q || undefined,
      page: Number.isInteger(page) && page > 0 ? page : 1,
      pageSize: 50,
    });
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal memuat pesanan." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Tidak diizinkan" }, { status: 401 });

  try {
    const body = await request.json();
    const id = Number(body.id);
    if (!Number.isInteger(id) || id <= 0 || !isStatus(body.status)) {
      return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
    }
    const updated = await updateBookingStatus(id, body.status);
    if (!updated) return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal mengupdate status." },
      { status: 500 },
    );
  }
}
