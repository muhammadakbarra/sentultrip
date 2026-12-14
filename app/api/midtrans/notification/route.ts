import { NextRequest, NextResponse } from "next/server";
import { verifyMidtransSignature } from "@/lib/midtrans";
import { createBooking, updateBookingStatus, getBookingByTripCode } from "@/lib/bookings";
import { getPackageDetail } from "@/data/packageDetails";
import { applyCoupon, computeQuote, validateCounts } from "@/lib/pricing";
import { getWaSettings } from "@/lib/wa-settings";
import { sendFonnteMessage, buildBookingNotifMessage } from "@/lib/fonnte";

type MidtransNotification = {
  order_id: string;
  status_code: string;
  gross_amount: string;
  signature_key: string;
  transaction_status: string;
  fraud_status?: string;
  custom_field1?: string;
};

export async function POST(req: NextRequest) {
  let body: MidtransNotification;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { order_id, status_code, gross_amount, signature_key, transaction_status, fraud_status, custom_field1 } = body;

  // Verify signature — return 200 either way so Midtrans always sees the endpoint as reachable
  if (!verifyMidtransSignature(String(order_id), String(status_code), String(gross_amount), String(signature_key ?? ""))) {
    return NextResponse.json({ ok: true, skipped: "invalid_signature" });
  }

  const isSuccess =
    (transaction_status === "capture" && fraud_status === "accept") ||
    transaction_status === "settlement";

  if (!isSuccess) {
    return NextResponse.json({ ok: true, status: transaction_status });
  }

  if (!custom_field1) {
    return NextResponse.json({ error: "Missing booking data" }, { status: 400 });
  }

  try {
    // Idempotency: skip if this order_id was already processed
    const existing = await getBookingByTripCode(order_id);
    if (existing) {
      return NextResponse.json({ ok: true, skipped: "already_processed" });
    }

    const d = JSON.parse(custom_field1) as {
      ps: string; sd: string;
      a: number; c: number; j?: number; nl: number; pu: number;
      fn: string; ph: string; em: string; ci: string;
      cp?: string; dp?: number; cm?: number;
    };

    if (!d.ps || !d.sd || !d.fn || !d.ph || !d.em || !d.ci) {
      return NextResponse.json({ error: "Incomplete booking data" }, { status: 400 });
    }

    const detail = getPackageDetail(d.ps);
    if (!detail) return NextResponse.json({ error: "Package not found" }, { status: 400 });

    const counts = { adult: d.a, child: d.c, jeep: d.j ?? 0, nasiLiwet: d.nl, pickup: d.pu };
    const countError = validateCounts(d.ps, counts);
    if (countError) return NextResponse.json({ error: countError }, { status: 400 });

    const quote = computeQuote(d.ps, detail.price, counts);
    const pricing = applyCoupon(quote.total, d.cp ? { discountPercent: Number(d.dp) || 0, commissionPercent: Number(d.cm) || 0 } : null);
    if (Number(gross_amount) !== pricing.total) {
      console.error("Midtrans webhook amount mismatch:", { order_id, gross_amount, expected: pricing.total });
      return NextResponse.json({ error: "Amount mismatch" }, { status: 400 });
    }

    const booking = await createBooking({
      packageSlug: d.ps,
      packageName: detail.name,
      tripCode: order_id,
      startDate: d.sd,
      endDate: d.sd,
      adultCount: counts.adult,
      childCount: counts.child,
      adultPrice: quote.adultPrice,
      childPrice: quote.childPrice,
      jeepCount: counts.jeep,
      jeepPrice: quote.jeepPrice,
      nasiLiwetCount: counts.nasiLiwet,
      nasiLiwetPrice: quote.nasiLiwetPrice,
      pickupCount: counts.pickup,
      pickupPrice: quote.pickupPrice,
      subtotalAmount: pricing.subtotal,
      discountAmount: pricing.discount,
      totalAmount: pricing.total,
      couponCode: d.cp ?? "",
      commissionAmount: pricing.commission,
      firstName: d.fn,
      lastName: "",
      email: d.em,
      phone: d.ph,
      address: "",
      city: d.ci,
      country: "Indonesia",
      paymentMethod: "midtrans",
    });

    await updateBookingStatus(booking.id, "confirmed");

    try {
      const waSettings = await getWaSettings();
      if (waSettings?.autoNotify && waSettings.fonnteToken && waSettings.targetNumber) {
        await sendFonnteMessage(
          waSettings.fonnteToken,
          waSettings.targetNumber,
          buildBookingNotifMessage(booking, "Sudah dibayar via Midtrans."),
        );
      }
    } catch {
      // Gagal notif tidak batalkan proses
    }
  } catch (err) {
    console.error("Midtrans webhook error:", err);
    // Return 200 so Midtrans does not retry (idempotency check above handles duplicates)
    return NextResponse.json({ ok: false, error: "internal_error" });
  }

  return NextResponse.json({ ok: true });
}
