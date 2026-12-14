import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const SITE_URL = "https://sentultrip.id";
export const BUSINESS = {
  name: "SentulTrip",
  phoneDisplay: "+62 857-7577-7430",
  phoneHref: "tel:+6285775777430",
  address:
    "Kp. Cibingbin RT 001 RW 006, Desa Bojong Koneng, Kec. Babakan Madang, Kabupaten Bogor, Jawa Barat 16810",
  instagramUrl: "https://www.instagram.com/sentultrip.id",
  mapsUrl: "https://maps.app.goo.gl/NUeTnwXNEoJ9eUwf8",
};

/** Layout bersama untuk halaman informasi (Tentang Kami, Kebijakan Privasi, S&K). */
export default function InfoPage({
  breadcrumb,
  eyebrow,
  title,
  subtitle,
  updated,
  jsonLd,
  children,
}: {
  breadcrumb: string;
  eyebrow: string;
  title: string;
  subtitle?: React.ReactNode;
  updated?: { iso: string; label: string };
  jsonLd?: object[];
  children: React.ReactNode;
}) {
  return (
    <>
      {jsonLd?.map((data, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
        />
      ))}
      <Navbar />
      <main className="info-page">
        <div className="info-breadcrumb-wrap">
          <nav aria-label="Breadcrumb" className="info-container info-breadcrumb">
            <Link href="/">Beranda</Link>
            <span>›</span>
            <strong>{breadcrumb}</strong>
          </nav>
        </div>

        <header className="info-container info-header">
          <p className="info-eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          {subtitle && <p className="info-subtitle">{subtitle}</p>}
          {updated && (
            <p className="info-updated">
              Terakhir diperbarui: <time dateTime={updated.iso}>{updated.label}</time>
            </p>
          )}
        </header>

        <div className="info-container info-body">{children}</div>
      </main>
      <Footer />

      <style>{`
        .info-page { background: #fff; color: #111; min-height: 100vh; }
        .info-container { max-width: 1140px; margin: 0 auto; padding-left: 24px; padding-right: 24px; }
        .info-breadcrumb-wrap { background: var(--color-bg-secondary); border-bottom: 1px solid var(--color-border); }
        .info-breadcrumb { display: flex; gap: 8px; align-items: center; padding-top: 12px; padding-bottom: 12px; font-size: 14px; color: #777; }
        .info-breadcrumb a { color: #777; }
        .info-breadcrumb strong { color: #222; font-weight: 600; }

        .info-header { padding-top: 48px; padding-bottom: 28px; }
        .info-eyebrow { font-size: 11px; font-weight: 600; letter-spacing: 3px; text-transform: uppercase; color: var(--color-green-primary); margin-bottom: 12px; }
        .info-header h1 { font-size: clamp(28px, 4vw, 40px); font-weight: 700; letter-spacing: -0.5px; color: #111; margin-bottom: 10px; }
        .info-subtitle { font-size: 15px; line-height: 1.7; color: #666; max-width: 680px; }
        .info-updated { font-size: 13px; color: #888; margin-top: 12px; }

        .info-body { padding-bottom: 72px; }
        .info-prose { max-width: 760px; }
        .info-prose h2 { font-size: 21px; font-weight: 700; color: #111; letter-spacing: -0.2px; margin: 36px 0 12px; }
        .info-prose h2:first-child { margin-top: 0; }
        .info-prose h3 { font-size: 16px; font-weight: 700; color: #222; margin: 20px 0 8px; }
        .info-prose p { font-size: 15px; line-height: 1.8; color: #444; margin-bottom: 12px; }
        .info-prose ul, .info-prose ol { padding-left: 22px; margin: 0 0 14px; }
        .info-prose li { font-size: 15px; line-height: 1.75; color: #444; margin-bottom: 6px; }
        .info-prose a { color: var(--color-green-primary); font-weight: 600; text-decoration: underline; text-underline-offset: 2px; }
        .info-prose strong { color: #222; }

        .info-card { background: var(--color-bg-secondary); border: 1px solid var(--color-border); border-radius: 14px; padding: 20px 22px; margin: 8px 0 20px; }
        .info-card p:last-child, .info-card ul:last-child { margin-bottom: 0; }
        .info-nap { list-style: none; padding: 0 !important; }
        .info-nap li { display: grid; grid-template-columns: 120px 1fr; gap: 12px; }
        .info-nap li span:first-child { color: #777; font-size: 14px; }

        @media (max-width: 640px) {
          .info-container { padding-left: 18px; padding-right: 18px; }
          .info-header { padding-top: 32px; padding-bottom: 20px; }
          .info-nap li { grid-template-columns: 1fr; gap: 0; margin-bottom: 10px; }
        }
      `}</style>
    </>
  );
}

/** Kartu kontak NAP (Nama, Alamat, Telepon) yang konsisten dengan JSON-LD di layout. */
export function ContactCard({ waHref }: { waHref: string }) {
  return (
    <div className="info-card">
      <ul className="info-nap">
        <li>
          <span>Nama usaha</span>
          <strong>{BUSINESS.name}</strong>
        </li>
        <li>
          <span>Alamat</span>
          <span>{BUSINESS.address}</span>
        </li>
        <li>
          <span>Telepon / WA</span>
          <span>
            <a href={BUSINESS.phoneHref}>{BUSINESS.phoneDisplay}</a> ·{" "}
            <a href={waHref} target="_blank" rel="noopener noreferrer">
              Chat WhatsApp
            </a>
          </span>
        </li>
        <li>
          <span>Instagram</span>
          <a href={BUSINESS.instagramUrl} target="_blank" rel="noopener noreferrer">
            @sentultrip.id
          </a>
        </li>
        <li>
          <span>Peta</span>
          <a href={BUSINESS.mapsUrl} target="_blank" rel="noopener noreferrer">
            Buka di Google Maps ↗
          </a>
        </li>
      </ul>
    </div>
  );
}
