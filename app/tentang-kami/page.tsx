import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import InfoPage, { BUSINESS, ContactCard, SITE_URL } from "@/components/InfoPage";
import packages from "@/data/packages";
import { waLink } from "@/lib/whatsapp";

const title = "Tentang Kami — SentulTrip";
const description =
  "SentulTrip adalah operator wisata lokal di Kp. Cibingbin, Bojong Koneng, Sentul Bogor: paket trekking curug & bukit, offroad jeep, dan kambing guling untuk acara villa.";
const url = `${SITE_URL}/tentang-kami`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: {
    title,
    description,
    url,
    siteName: "SentulTrip",
    locale: "id_ID",
    type: "website",
    images: [{ url: "/produk/CURUG-CIBINGBIN.webp", alt: "Trekking menuju Curug Cibingbin bersama SentulTrip" }],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/produk/CURUG-CIBINGBIN.webp"],
  },
};

const formatRupiah = (n: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);

const photos = [
  { src: "/produk/CURUG-CIBINGBIN.webp", alt: "Peserta trekking di Curug Cibingbin, Sentul" },
  { src: "/produk/ofroad-sentul.webp", alt: "Jeep offroad SentulTrip di jalur tanah Sentul" },
  { src: "/produk/leuwi-hejo.webp", alt: "Kolam alami Leuwi Hejo di kawasan Sentul" },
];

export default function TentangKamiPage() {
  const trekking = packages.filter((p) => p.type === "trekking");
  const offroad = packages.filter((p) => p.type === "offroad");
  const waHref = waLink("Halo SentulTrip, saya ingin bertanya tentang paket wisata di Sentul.");

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "AboutPage",
      name: title,
      url,
      description,
      about: {
        "@type": "LocalBusiness",
        name: BUSINESS.name,
        url: SITE_URL,
        telephone: BUSINESS.phoneDisplay,
        address: {
          "@type": "PostalAddress",
          streetAddress: "Kp. Cibingbin RT 001 RW 006, Desa Bojong Koneng, Kec. Babakan Madang",
          addressLocality: "Kabupaten Bogor",
          addressRegion: "Jawa Barat",
          postalCode: "16810",
          addressCountry: "ID",
        },
        sameAs: [BUSINESS.instagramUrl],
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Beranda", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Tentang Kami", item: url },
      ],
    },
  ];

  return (
    <InfoPage
      breadcrumb="Tentang Kami"
      eyebrow="Tentang Kami"
      title="Operator Wisata Lokal dari Kaki Bukit Sentul"
      subtitle="SentulTrip menyelenggarakan trekking curug & bukit, offroad jeep, dan kambing guling untuk acara di sekitar Sentul, Kabupaten Bogor."
      jsonLd={jsonLd}
    >
      <div className="about-photos">
        {photos.map((photo, i) => (
          <div className="about-photo" key={photo.src}>
            <Image
              src={photo.src}
              alt={photo.alt}
              fill
              style={{ objectFit: "cover" }}
              sizes="(max-width: 640px) 100vw, 360px"
              priority={i === 0}
            />
          </div>
        ))}
      </div>

      <div className="info-prose">
        <h2>Siapa SentulTrip</h2>
        <p>
          SentulTrip adalah operator wisata lokal yang berbasis di Kp. Cibingbin, Desa Bojong Koneng, Kecamatan
          Babakan Madang, Kabupaten Bogor — kawasan perbukitan Sentul yang menjadi titik awal banyak jalur curug dan
          bukit. Kami mengantar wisatawan menjelajah jalur trekking, menyusuri sungai dan curug, naik jeep offroad,
          sampai menyiapkan kambing guling untuk acara di villa.
        </p>
        <p>
          Trip kami dipandu oleh guide lokal yang mengenal jalur di sekitar Sentul. Di hari keberangkatan, guide
          menilai kondisi jalur terlebih dahulu; bila cuaca atau kondisi jalur tidak aman, rute disesuaikan atau
          jadwal diatur ulang sesuai kesepakatan.
        </p>
        <p>
          Penilaian pelanggan kami di Google saat ini <strong>4.8 dari 8 ulasan</strong> —{" "}
          <a href={BUSINESS.mapsUrl} target="_blank" rel="noopener noreferrer">
            lihat profil Google kami
          </a>
          .
        </p>

        <h2>Layanan Kami</h2>
        <h3>Paket trekking (harga per orang)</h3>
        <ul>
          {trekking.map((p) => (
            <li key={p.slug}>
              <Link href={`/paket/${p.slug}`}>{p.name}</Link> — {p.duration}, {formatRupiah(p.price)} / {p.priceUnit}
            </li>
          ))}
        </ul>
        <h3>Offroad jeep (harga per jeep, maks. 4 orang)</h3>
        <ul>
          {offroad.map((p) => (
            <li key={p.slug}>
              <Link href={`/paket/${p.slug}`}>{p.name}</Link> — {p.duration}, {formatRupiah(p.price)} / {p.priceUnit}
            </li>
          ))}
        </ul>
        <h3>Kambing guling &amp; panduan wisata</h3>
        <ul>
          <li>
            <Link href="/kambing-guling">Paket Kambing Guling Sentul</Link> — live cooking di villa atau rumah area
            Sentul, dipesan via WhatsApp.
          </li>
          <li>
            <Link href="/blog">Blog SentulTrip</Link> — panduan rute, waktu terbaik berkunjung, dan tips keselamatan
            trekking di Sentul.
          </li>
        </ul>

        <h2>Cara Booking</h2>
        <ol>
          <li>
            Pilih paket di halaman <Link href="/#paket">Paket Wisata</Link>, lalu klik tombol{" "}
            <strong>Cek Ketersediaan</strong>.
          </li>
          <li>
            Pilih tanggal (paling cepat H-1 / untuk besok) dan jumlah peserta. Paket trekking minimal 3 orang
            dewasa; offroad dihitung per jeep dengan kapasitas maksimal 4 orang.
          </li>
          <li>Isi data pemesan, lalu lakukan pembayaran lunas melalui transfer bank.</li>
          <li>Admin kami mengecek pembayaran dan mengonfirmasi pesanan secara manual via WhatsApp.</li>
        </ol>
        <p>
          Lebih nyaman bertanya dulu? Hubungi kami lewat{" "}
          <a href={waHref} target="_blank" rel="noopener noreferrer">
            WhatsApp
          </a>
          . Ketentuan lengkap ada di halaman <Link href="/syarat-ketentuan">Syarat &amp; Ketentuan</Link> dan{" "}
          <Link href="/kebijakan-privasi">Kebijakan Privasi</Link>.
        </p>

        <h2>Alamat &amp; Kontak</h2>
        <ContactCard waHref={waHref} />
      </div>

      <style>{`
        .about-photos { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-bottom: 40px; }
        .about-photo { position: relative; aspect-ratio: 4 / 3; border-radius: 14px; overflow: hidden; background: var(--color-bg-secondary); }
        @media (max-width: 640px) {
          .about-photos { grid-template-columns: 1fr; }
          .about-photo:not(:first-child) { display: none; }
        }
      `}</style>
    </InfoPage>
  );
}
