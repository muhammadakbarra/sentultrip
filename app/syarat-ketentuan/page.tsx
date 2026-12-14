import type { Metadata } from "next";
import Link from "next/link";
import InfoPage, { ContactCard, SITE_URL } from "@/components/InfoPage";
import { waLink } from "@/lib/whatsapp";

const title = "Syarat & Ketentuan — SentulTrip";
const description =
  "Syarat dan ketentuan pemesanan paket trekking dan offroad SentulTrip: minimal peserta, pembayaran lunas via transfer, jadwal & cuaca, perubahan jadwal, dan keselamatan.";
const url = `${SITE_URL}/syarat-ketentuan`;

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
  },
  twitter: {
    card: "summary",
    title,
    description,
  },
};

export default function SyaratKetentuanPage() {
  const waHref = waLink("Halo SentulTrip, saya ingin bertanya tentang syarat & ketentuan pemesanan.");

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: title,
      url,
      description,
      dateModified: "2026-12-14",
      publisher: { "@type": "Organization", name: "SentulTrip", url: SITE_URL },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Beranda", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Syarat & Ketentuan", item: url },
      ],
    },
  ];

  return (
    <InfoPage
      breadcrumb="Syarat & Ketentuan"
      eyebrow="Legal"
      title="Syarat & Ketentuan"
      subtitle="Mohon baca ketentuan berikut sebelum memesan paket trekking atau offroad SentulTrip. Dengan melakukan pemesanan, Anda dianggap telah memahami dan menyetujuinya."
      updated={{ iso: "2026-12-14", label: "14 Desember 2026" }}
      jsonLd={jsonLd}
    >
      <div className="info-prose">
        <h2>1. Pemesanan</h2>
        <ul>
          <li>
            Pemesanan dapat dilakukan online melalui tombol <strong>Cek Ketersediaan</strong> di halaman paket,
            atau melalui WhatsApp.
          </li>
          <li>
            Paket trekking dihitung per orang dengan <strong>minimal 3 orang dewasa</strong> per pemesanan.
          </li>
          <li>
            Paket offroad dihitung <strong>per jeep</strong>, dengan kapasitas <strong>maksimal 4 orang per jeep</strong>.
          </li>
          <li>
            Pemesanan online paling lambat <strong>H-1</strong> (tanggal paling cepat adalah besok).
          </li>
          <li>
            Pemesan wajib mengisi data yang benar dan dapat dihubungi (nama lengkap, nomor WhatsApp aktif, email, dan
            kota asal).
          </li>
          <li>
            Batas usia minimum dan tingkat kesulitan berbeda untuk tiap paket; silakan cek di halaman{" "}
            <Link href="/#paket">paket</Link> masing-masing.
          </li>
          <li>
            Pemesanan <Link href="/kambing-guling">kambing guling</Link> dilakukan via WhatsApp, dengan ketentuan
            pembayaran yang disampaikan langsung oleh admin.
          </li>
        </ul>

        <h2>2. Harga dan pembayaran</h2>
        <ul>
          <li>Harga yang berlaku adalah harga yang tertera di halaman paket saat pemesanan, dalam Rupiah.</li>
          <li>
            Pemesanan online dibayar <strong>lunas melalui transfer bank</strong> saat pemesanan.
          </li>
          <li>
            Pesanan dinyatakan terkonfirmasi setelah pembayaran dicek dan <strong>dikonfirmasi oleh admin via
            WhatsApp</strong>. Simpan bukti transfer Anda sampai trip selesai.
          </li>
          <li>Biaya di luar yang tercantum pada bagian &quot;Sudah Termasuk&quot; di halaman paket menjadi tanggungan peserta.</li>
        </ul>

        <h2>3. Jadwal dan cuaca</h2>
        <p>
          Trip berjalan sesuai tanggal dan waktu kumpul yang telah dikonfirmasi admin. Peserta diharapkan tiba di
          titik kumpul tepat waktu agar rundown tidak terganggu.
        </p>
        <p>
          Kondisi alam di Sentul dapat berubah, terutama saat musim hujan. Guide akan menilai kondisi jalur sebelum
          dan selama perjalanan. Bila jalur atau cuaca dinilai tidak aman, rute disesuaikan atau jadwal diatur ulang
          sesuai kesepakatan dengan peserta.
        </p>

        <h2>4. Perubahan jadwal dan pembatalan</h2>
        <ul>
          <li>
            Permintaan perubahan jadwal atau pembatalan disampaikan secepatnya melalui WhatsApp admin, dengan
            menyebutkan nama pemesan dan tanggal trip.
          </li>
          <li>Perubahan jadwal mengikuti ketersediaan tanggal dan guide.</li>
          <li>
            Ketentuan pengembalian dana atas pembatalan dikoordinasikan dengan admin via WhatsApp.
          </li>
          <li>
            Bila trip dijadwalkan ulang karena alasan keselamatan (cuaca atau kondisi jalur), tanggal pengganti
            ditentukan bersama sesuai kesepakatan.
          </li>
        </ul>
        {/* TODO(owner): isi ketentuan refund yang pasti — batas waktu pembatalan (mis. H-berapa), persentase pengembalian dana, dan biaya reschedule bila ada. */}

        <h2>5. Keselamatan peserta</h2>
        <ul>
          <li>Peserta wajib mengikuti arahan guide selama kegiatan berlangsung.</li>
          <li>
            Peserta wajib menginformasikan kondisi kesehatan yang perlu diperhatikan (misalnya riwayat penyakit,
            cedera, atau kehamilan) sebelum trip, dan memastikan diri dalam kondisi sehat untuk beraktivitas di alam.
          </li>
          <li>Peserta anak-anak wajib didampingi orang tua atau wali dewasa sepanjang kegiatan.</li>
          <li>
            Kenakan perlengkapan sesuai daftar &quot;Yang Perlu Dibawa&quot; dan perhatikan &quot;Catatan
            Keamanan&quot; di halaman paket. Baca juga{" "}
            <Link href="/blog/persiapan-keselamatan-trekking-sentul">panduan persiapan dan keselamatan trekking</Link>.
          </li>
          <li>Demi keselamatan bersama, guide dapat menyesuaikan rute atau tempo perjalanan sesuai kondisi peserta.</li>
        </ul>

        <h2>6. Barang pribadi dan lingkungan</h2>
        <ul>
          <li>
            Barang bawaan pribadi (ponsel, kamera, dompet, dan lainnya) menjadi tanggung jawab masing-masing peserta.
            Gunakan kantong anti air untuk barang elektronik, terutama di rute sungai dan curug.
          </li>
          <li>Bawa kembali sampah Anda dan jaga kebersihan jalur serta area curug.</li>
        </ul>

        <h2>7. Data pribadi</h2>
        <p>
          Data yang Anda berikan saat pemesanan diproses sesuai{" "}
          <Link href="/kebijakan-privasi">Kebijakan Privasi</Link> kami.
        </p>

        <h2>8. Perubahan syarat & ketentuan</h2>
        <p>
          SentulTrip dapat memperbarui syarat & ketentuan ini sewaktu-waktu. Versi yang berlaku adalah versi yang
          tampil di halaman ini pada saat pemesanan.
        </p>

        <h2>9. Kontak</h2>
        <p>Ada pertanyaan sebelum memesan? Hubungi kami:</p>
        <ContactCard waHref={waHref} />
      </div>
    </InfoPage>
  );
}
