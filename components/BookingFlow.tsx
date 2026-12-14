"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  JEEP_CAPACITY,
  NASI_LIWET_MIN,
  NASI_LIWET_PRICE,
  PRICE_TIERS,
  activeTierIndex,
  computeQuote,
  formatRupiah as formatPrice,
  getPickupInfo,
  getPriceUnit,
  minBookingDate,
  validateCounts,
} from "@/lib/pricing";

type BookingFlowProps = {
  packageSlug: string;
  packageName: string;
  price: number;
  marketPrice?: number;
};

function dateOnly(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function monthLabel(date: Date) {
  return new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(date);
}

function formatDisplayDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(parseDate(value));
}

const dayLabels = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

function Counter({ label, value, onDecrease, onIncrease }: { label: string; value: number; onDecrease: () => void; onIncrease: () => void }) {
  return (
    <div className="traveller-counter">
      <button type="button" onClick={onDecrease} aria-label={`Kurangi ${label}`}>−</button>
      <strong aria-live="polite">{value}</strong>
      <button type="button" onClick={onIncrease} aria-label={`Tambah ${label}`}>+</button>
    </div>
  );
}

export default function BookingFlow({ packageSlug, packageName, price, marketPrice }: BookingFlowProps) {
  const router = useRouter();
  const unit = getPriceUnit(packageSlug);
  const isJeep = unit === "jeep";
  const minDate = useMemo(() => minBookingDate(), []);
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const date = parseDate(minDate);
    return new Date(date.getFullYear(), date.getMonth(), 1);
  });
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"date" | "travellers">("date");
  const [startDate, setStartDate] = useState(minDate);
  const [adultCount, setAdultCount] = useState(isJeep ? 1 : 0);
  const [childCount, setChildCount] = useState(0);
  const [jeepCount, setJeepCount] = useState(isJeep ? 1 : 0);
  const [nasiLiwetCount, setNasiLiwetCount] = useState(0);
  const [pickupCount, setPickupCount] = useState(0);

  const counts = { adult: adultCount, child: childCount, jeep: jeepCount, nasiLiwet: nasiLiwetCount, pickup: pickupCount };
  const quote = computeQuote(packageSlug, price, counts);
  const countError = validateCounts(packageSlug, counts);
  const totalCount = adultCount + childCount;
  const pickup = getPickupInfo(packageSlug);
  const hasMarketPrice = Boolean(marketPrice && marketPrice > price);
  const marketTotal = hasMarketPrice && !isJeep
    ? quote.total - quote.adultPrice * adultCount - quote.childPrice * childCount + adultCount * marketPrice! + childCount * (marketPrice! - 20000)
    : 0;

  const calendarDays = useMemo(() => {
    const firstDay = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1);
    const startOffset = firstDay.getDay();
    const daysInMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 0).getDate();
    const cells: Array<{ key: string; label: string; value?: string; disabled?: boolean }> = [];

    for (let i = 0; i < startOffset; i += 1) {
      cells.push({ key: `empty-${i}`, label: "" });
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      const value = dateOnly(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), day));
      cells.push({ key: value, label: String(day), value, disabled: value < minDate });
    }

    return cells;
  }, [minDate, visibleMonth]);

  const minDateObject = parseDate(minDate);
  const canGoPrevMonth =
    visibleMonth.getFullYear() > minDateObject.getFullYear() ||
    visibleMonth.getMonth() > minDateObject.getMonth();

  // Per orang: dewasa langsung lompat ke minimum 3. Per jeep: minimal 1 dewasa, jeep ikut bertambah kalau penuh.
  const increaseAdult = () => {
    if (isJeep) {
      setAdultCount((c) => c + 1);
      if (totalCount + 1 > jeepCount * JEEP_CAPACITY) setJeepCount((j) => j + 1);
    } else {
      setAdultCount((c) => (c < 3 ? 3 : c + 1));
    }
  };
  const decreaseAdult = () => setAdultCount((c) => (isJeep ? Math.max(1, c - 1) : c <= 3 ? 0 : c - 1));
  const increaseChild = () => {
    setChildCount((c) => c + 1);
    if (isJeep && totalCount + 1 > jeepCount * JEEP_CAPACITY) setJeepCount((j) => j + 1);
  };
  const decreaseChild = () => setChildCount((c) => Math.max(0, c - 1));
  const increaseJeep = () => setJeepCount((c) => Math.min(20, c + 1));
  const decreaseJeep = () => setJeepCount((c) => Math.max(1, Math.max(c - 1, Math.ceil(totalCount / JEEP_CAPACITY))));
  const increaseNasiLiwet = () => setNasiLiwetCount((c) => (c === 0 ? NASI_LIWET_MIN : c + 1));
  const decreaseNasiLiwet = () => setNasiLiwetCount((c) => (c <= NASI_LIWET_MIN ? 0 : c - 1));
  const increasePickup = () => setPickupCount((c) => c + 1);
  const decreasePickup = () => setPickupCount((c) => Math.max(0, c - 1));

  const close = () => {
    setOpen(false);
    setStep("date");
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setStep("date");
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const goCheckout = () => {
    if (countError) return;
    const query = new URLSearchParams({
      package: packageSlug,
      startDate,
      adult: String(adultCount),
      child: String(childCount),
      nasiLiwet: String(nasiLiwetCount),
      pickup: String(pickupCount),
    });
    if (isJeep) query.set("jeep", String(jeepCount));
    router.push(`/checkout?${query.toString()}`);
  };

  return (
    <>
      <button type="button" className="primary-cta availability-btn" onClick={() => setOpen(true)}>
        Cek Ketersediaan
      </button>

      {open ? createPortal(
        <div
          className="booking-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Pesan ${packageName}`}
        >
          <div className={`booking-modal-card${step === "travellers" ? " wide" : ""}`}>
            <button type="button" className="booking-modal-close" aria-label="Tutup" onClick={close}>
              ×
            </button>

            {step === "date" ? (
              <div>
                <p className="booking-modal-kicker">Cek Ketersediaan</p>
                <h2 className="booking-modal-title">Pilih tanggal perjalanan</h2>

                <div className="booking-calendar">
                  <div className="booking-calendar-head">
                    <button
                      type="button"
                      aria-label="Bulan sebelumnya"
                      onClick={() => setVisibleMonth((date) => new Date(date.getFullYear(), date.getMonth() - 1, 1))}
                      disabled={!canGoPrevMonth}
                    >
                      ‹
                    </button>
                    <strong>{monthLabel(visibleMonth)}</strong>
                    <button
                      type="button"
                      aria-label="Bulan berikutnya"
                      onClick={() => setVisibleMonth((date) => new Date(date.getFullYear(), date.getMonth() + 1, 1))}
                    >
                      ›
                    </button>
                  </div>
                  <div className="booking-calendar-weekdays">
                    {dayLabels.map((day) => <span key={day}>{day}</span>)}
                  </div>
                  <div className="booking-calendar-grid">
                    {calendarDays.map((day) =>
                      day.value ? (
                        <button
                          key={day.key}
                          type="button"
                          disabled={day.disabled}
                          aria-pressed={day.value === startDate}
                          className={day.value === startDate ? "selected" : ""}
                          onClick={() => setStartDate(day.value!)}
                        >
                          {day.label}
                        </button>
                      ) : (
                        <span key={day.key} />
                      ),
                    )}
                  </div>
                </div>

                <button type="button" className="booking-modal-primary" onClick={() => setStep("travellers")}>
                  Lanjutkan
                </button>
              </div>
            ) : (
              <div>
                <p className="booking-modal-kicker">Tipe Paket</p>
                <h2 className="booking-modal-title">{isJeep ? "Pilih jumlah jeep & peserta" : "Pilih jumlah traveller"}</h2>

                <div className="booking-travellers-layout">
                  <div className="booking-travellers-left">
                    {isJeep ? (
                      <>
                        <p className="booking-addons-label">Jeep</p>
                        <div className="package-type-card">
                          <div>
                            <h3>Jeep 4x4</h3>
                            <p>{formatPrice(price)} / jeep</p>
                            <small>Maks. {JEEP_CAPACITY} peserta per jeep · termasuk driver &amp; BBM</small>
                          </div>
                          <Counter label="jeep" value={jeepCount} onDecrease={decreaseJeep} onIncrease={increaseJeep} />
                        </div>
                        <p className="booking-addons-label">Peserta</p>
                        <div className="package-type-card">
                          <div>
                            <h3>Dewasa</h3>
                            <small>Sudah termasuk harga jeep</small>
                          </div>
                          <Counter label="dewasa" value={adultCount} onDecrease={decreaseAdult} onIncrease={increaseAdult} />
                        </div>
                        <div className="package-type-card">
                          <div>
                            <h3>Anak</h3>
                            <small>Dihitung dalam kapasitas jeep</small>
                          </div>
                          <Counter label="anak" value={childCount} onDecrease={decreaseChild} onIncrease={increaseChild} />
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="booking-addons-label">Peserta</p>
                        <div className="package-type-card">
                          <div>
                            <h3>Dewasa</h3>
                            {hasMarketPrice && <s className="pkg-market-price">{formatPrice(marketPrice!)} / orang</s>}
                            <p>{formatPrice(quote.adultPrice)} / orang</p>
                            <small>Minimum pemesanan 3 orang{quote.adultPrice < price ? ` · Hemat Rp ${((price - quote.adultPrice) / 1000).toFixed(0)}k/orang` : ""}</small>
                          </div>
                          <Counter label="dewasa" value={adultCount} onDecrease={decreaseAdult} onIncrease={increaseAdult} />
                        </div>
                        <div className="package-type-card">
                          <div>
                            <h3>Anak</h3>
                            {hasMarketPrice && <s className="pkg-market-price">{formatPrice(marketPrice! - 20000)} / orang</s>}
                            <p>{formatPrice(quote.childPrice)} / orang</p>
                          </div>
                          <Counter label="anak" value={childCount} onDecrease={decreaseChild} onIncrease={increaseChild} />
                        </div>
                      </>
                    )}

                    <p className="booking-addons-label">Tambahan (opsional)</p>

                    <div className="package-type-card">
                      <div>
                        <h3>Nasi Liwet Komplit</h3>
                        <p>{formatPrice(NASI_LIWET_PRICE)} / porsi</p>
                        <small>Min. {NASI_LIWET_MIN} porsi · Saung Sunda · Menu lengkap</small>
                      </div>
                      <Counter label="nasi liwet" value={nasiLiwetCount} onDecrease={decreaseNasiLiwet} onIncrease={increaseNasiLiwet} />
                    </div>

                    <div className="package-type-card">
                      <div>
                        <h3>Mobil Pick-up</h3>
                        <p>{formatPrice(pickup.price)} / mobil (pp)</p>
                        <small>Maks. 10 pax/mobil · Start {pickup.meetingPoint}</small>
                      </div>
                      <Counter label="mobil pick-up" value={pickupCount} onDecrease={decreasePickup} onIncrease={increasePickup} />
                    </div>
                  </div>

                  <div className="booking-travellers-right">
                    {!isJeep && (
                      <div className="booking-tier-info">
                        <p className="booking-tier-title">🎉 Makin banyak, makin hemat!</p>
                        <table className="booking-tier-table">
                          <thead>
                            <tr>
                              <th>Total Peserta</th>
                              <th>Dewasa</th>
                              <th>Anak</th>
                            </tr>
                          </thead>
                          <tbody>
                            {PRICE_TIERS.map((tier, i) => (
                              <tr key={tier.label} className={i === activeTierIndex(totalCount) ? "active" : ""}>
                                <td>{tier.label}</td>
                                <td>{formatPrice(price - tier.discount)}</td>
                                <td>{formatPrice(price - 20000 - tier.discount)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    <div className="booking-summary-box">
                      <h3>Ringkasan Pemesanan</h3>
                      <div><span>Nama Paket</span><strong>{packageName}</strong></div>
                      <div><span>Tanggal Mulai</span><strong>{formatDisplayDate(startDate)}</strong></div>
                      {isJeep && <div><span>Peserta</span><strong>{adultCount} Dewasa{childCount > 0 ? `, ${childCount} Anak` : ""}</strong></div>}
                      {quote.lines.map((line) => (
                        <div key={line.key}><span>{line.label} × {line.quantity}</span><strong>{formatPrice(line.total)}</strong></div>
                      ))}
                      <div>
                        <span>Total</span>
                        <div style={{ textAlign: "right" }}>
                          {marketTotal > quote.total && <s className="summary-market-total">{formatPrice(marketTotal)}</s>}
                          <strong>{formatPrice(quote.total)}</strong>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  className="booking-modal-primary"
                  disabled={Boolean(countError)}
                  onClick={goCheckout}
                  style={{ marginTop: 20 }}
                >
                  Proses
                </button>
                {countError ? <p className="booking-help">{countError}</p> : null}
              </div>
            )}
          </div>
        </div>,
        document.body
      ) : null}
    </>
  );
}
