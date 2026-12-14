"use client";

import { useEffect } from "react";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

/**
 * Kirim konversi sekali per pesanan (dedupe via localStorage + transaction_id di Google Ads).
 * - Google Ads: butuh NEXT_PUBLIC_GOOGLE_ADS_ID berformat "AW-xxxx" dan NEXT_PUBLIC_GOOGLE_ADS_CONVERSION_LABEL.
 * - GA4: event `generate_lead` (pesanan dibuat, pembayaran masih menunggu konfirmasi admin).
 * Tidak ada data pribadi yang dikirim — hanya kode pesanan dan nilai.
 */
export default function AdsConversion({ transactionId, value }: { transactionId: string; value: number }) {
  useEffect(() => {
    const storageKey = `st-conv:${transactionId}`;
    try {
      if (localStorage.getItem(storageKey)) return;
      localStorage.setItem(storageKey, "1");
    } catch {
      // localStorage diblokir — tetap kirim; Google Ads dedupe lewat transaction_id
    }

    // Sama persis dengan snippet gtag di layout: gtag.js butuh objek `arguments`, bukan array.
    window.dataLayer = window.dataLayer || [];
    const gtag =
      window.gtag ??
      function gtagShim() {
        // eslint-disable-next-line prefer-rest-params
        window.dataLayer!.push(arguments);
      };

    gtag("event", "generate_lead", { currency: "IDR", value, transaction_id: transactionId });

    const adsId = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID;
    const label = process.env.NEXT_PUBLIC_GOOGLE_ADS_CONVERSION_LABEL;
    if (adsId?.startsWith("AW-") && label) {
      gtag("event", "conversion", {
        send_to: `${adsId}/${label}`,
        value,
        currency: "IDR",
        transaction_id: transactionId,
      });
    }
  }, [transactionId, value]);

  return null;
}
