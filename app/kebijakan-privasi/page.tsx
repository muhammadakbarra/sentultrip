import type { Metadata } from "next";
import Link from "next/link";
import InfoPage, { ContactCard, SITE_URL } from "@/components/InfoPage";
import { waLink } from "@/lib/whatsapp";

const title = "Kebijakan Privasi — SentulTrip";
const description =
  "Bagaimana SentulTrip mengumpulkan, menggunakan, dan melindungi data pribadi Anda saat memesan paket wisata, sesuai UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi.";
const url = `${SITE_URL}/kebijakan-privasi`;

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

export default function KebijakanPrivasiPage() {
  const waHref = waLink("Halo SentulTrip, saya ingin mengajukan permintaan terkait data pribadi saya.");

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
        { "@type": "ListItem", position: 2, name: "Kebijakan Privasi", item: url },
      ],
    },
  ];

  return (
    <InfoPage
      breadcrumb="Kebijakan Privasi"
      eyebrow="Legal"
      title="Kebijakan Privasi"
      subtitle="Kami hanya meminta data yang diperlukan untuk memproses pesanan Anda, dan memperlakukannya sesuai Undang-Undang No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP)."
      updated={{ iso: "2026-12-14", label: "14 Desember 2026" }}
      jsonLd={jsonLd}
    >
      <div className="info-prose">
        <h2>1. Ruang lingkup</h2>
        <p>
          Kebijakan ini berlaku untuk website sentultrip.id, formulir pemesanan (checkout), serta komunikasi
          pemesanan melalui WhatsApp dengan SentulTrip. Dengan menggunakan website dan melakukan pemesanan, Anda
          memahami cara kami memproses data pribadi seperti dijelaskan di bawah.
        </p>

        <h2>2. Data yang kami kumpulkan</h2>
        <h3>Data yang Anda isi saat checkout</h3>
        <ul>
          <li>Nama lengkap</li>
          <li>Nomor HP / WhatsApp</li>
          <li>Alamat email</li>
          <li>Kota asal</li>
          <li>
            Detail pesanan: paket yang dipilih, tanggal trip, jumlah peserta dewasa dan anak, serta tambahan yang
            dipilih (misalnya konsumsi atau penjemputan)
          </li>
          <li>Informasi pembayaran yang diperlukan untuk mencocokkan transfer Anda</li>
        </ul>
        <h3>Data dari percakapan WhatsApp</h3>
        <p>
          Bila Anda menghubungi kami via WhatsApp, kami menerima nomor WhatsApp, nama profil, dan isi pesan yang
          Anda kirim untuk keperluan pemesanan atau pertanyaan.
        </p>
        <h3>Data yang terkumpul otomatis</h3>
        <p>
          Saat Anda mengunjungi website, layanan analitik dan iklan menggunakan cookie atau teknologi serupa untuk
          mencatat informasi teknis seperti halaman yang dikunjungi, perkiraan lokasi (tingkat kota), jenis perangkat
          dan browser, serta sumber kunjungan.
        </p>

        <h2>3. Tujuan penggunaan data</h2>
        <ul>
          <li>Memproses, memverifikasi pembayaran, dan mengonfirmasi pesanan Anda.</li>
          <li>
            Menghubungi Anda via WhatsApp terkait pesanan: konfirmasi, informasi titik kumpul, perubahan jadwal,
            atau kondisi cuaca.
          </li>
          <li>Melayani pertanyaan, keluhan, dan permintaan Anda.</li>
          <li>Memahami penggunaan website dan mengukur efektivitas iklan agar layanan kami lebih baik.</li>
          <li>Memenuhi kewajiban administrasi dan hukum yang berlaku.</li>
        </ul>
        <p>Kami tidak menjual data pribadi Anda kepada pihak mana pun.</p>

        <h2>4. Pihak ketiga yang memproses data</h2>
        <p>Untuk menjalankan layanan, sebagian data diproses oleh penyedia layanan berikut:</p>
        <ul>
          <li>
            <strong>Fonnte</strong> — layanan pengiriman notifikasi WhatsApp terkait pesanan (misalnya nama, nomor
            WhatsApp, dan ringkasan pesanan).
          </li>
          <li>
            <strong>Google Analytics</strong> — mengukur lalu lintas dan perilaku pengunjung website melalui cookie.
          </li>
          <li>
            <strong>Google Ads</strong> — mengukur kinerja iklan (konversi) melalui cookie.
          </li>
          <li>
            <strong>Penyedia payment gateway</strong> — apabila di kemudian hari kami menggunakan payment gateway,
            data yang diperlukan untuk transaksi akan diproses oleh penyedia tersebut sesuai kebijakan privasinya.
          </li>
          <li>
            <strong>Penyedia hosting dan penyimpanan data</strong> — tempat website dan data pesanan disimpan.
          </li>
        </ul>
        {/* TODO(owner): sebutkan nama penyedia hosting/database dan payment gateway (jika sudah aktif) bila ingin lebih transparan. */}

        <h2>5. Cookie dan cara mengaturnya</h2>
        <p>
          Anda dapat menghapus atau memblokir cookie melalui pengaturan browser. Untuk Google, Anda juga bisa memakai{" "}
          <a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener noreferrer">
            Google Analytics Opt-out Add-on
          </a>{" "}
          dan mengatur preferensi iklan di{" "}
          <a href="https://myadcenter.google.com/" target="_blank" rel="noopener noreferrer">
            Pusat Iklan Saya (Google)
          </a>
          . Menonaktifkan cookie tidak menghalangi Anda melakukan pemesanan.
        </p>

        <h2>6. Penyimpanan dan retensi data</h2>
        <p>
          Data pesanan disimpan selama diperlukan untuk memproses pesanan, melayani pertanyaan atau keluhan setelah
          trip, dan memenuhi kewajiban administrasi. Setelah tidak diperlukan lagi, data akan dihapus atau
          dianonimkan.
        </p>
        {/* TODO(owner): tentukan jangka waktu retensi yang pasti (misalnya berapa bulan/tahun setelah tanggal trip). */}

        <h2>7. Keamanan data</h2>
        <p>
          Kami membatasi akses data pesanan hanya untuk admin yang menangani pemesanan dan menggunakan layanan dengan
          koneksi terenkripsi (HTTPS). Meski demikian, tidak ada sistem yang sepenuhnya bebas risiko; jika terjadi
          kegagalan pelindungan data pribadi, kami akan memberi tahu Anda sesuai ketentuan UU PDP.
        </p>

        <h2>8. Hak Anda</h2>
        <p>Sesuai UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi, Anda berhak untuk:</p>
        <ul>
          <li>meminta informasi dan akses atas data pribadi Anda yang kami simpan;</li>
          <li>memperbaiki data yang tidak akurat atau tidak lengkap;</li>
          <li>meminta penghapusan data pribadi Anda;</li>
          <li>menarik kembali persetujuan pemrosesan data;</li>
          <li>mengajukan keberatan atas pemrosesan data tertentu.</li>
        </ul>
        <p>
          Ajukan permintaan melalui{" "}
          <a href={waHref} target="_blank" rel="noopener noreferrer">
            WhatsApp SentulTrip
          </a>{" "}
          dengan menyebutkan nama dan nomor yang dipakai saat memesan. Kami akan memverifikasi identitas Anda sebelum
          memproses permintaan. Data yang masih diperlukan untuk pesanan yang sedang berjalan atau kewajiban hukum
          mungkin belum dapat dihapus segera.
        </p>

        <h2>9. Data peserta anak</h2>
        <p>
          Pemesanan dilakukan oleh orang dewasa. Untuk peserta anak, kami hanya mencatat jumlah peserta yang
          diberikan oleh pemesan, tanpa meminta data pribadi anak secara terpisah.
        </p>

        <h2>10. Perubahan kebijakan</h2>
        <p>
          Kebijakan ini dapat diperbarui sewaktu-waktu, misalnya saat ada layanan baru. Tanggal &quot;Terakhir
          diperbarui&quot; di atas akan disesuaikan. Lihat juga{" "}
          <Link href="/syarat-ketentuan">Syarat &amp; Ketentuan</Link> kami.
        </p>

        <h2>11. Kontak</h2>
        <p>Pertanyaan tentang kebijakan ini atau data pribadi Anda dapat disampaikan ke:</p>
        <ContactCard waHref={waHref} />
      </div>
    </InfoPage>
  );
}
