import { Link } from "react-router-dom";
import { PRIVACY_NOTICE_VERSION, TERMS_VERSION } from "@skill-coach/shared";

const operator = import.meta.env.VITE_OPERATOR_NAME?.trim();
const contact = import.meta.env.VITE_PRIVACY_EMAIL?.trim();

function LegalLayout({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <main
      data-theme="skillcoach"
      className="mx-auto min-h-screen max-w-3xl px-4 py-8 text-slate-800 sm:px-8 sm:py-12"
    >
      <Link
        to="/"
        className="text-sm font-semibold text-[#5044B8] hover:underline"
      >
        ← Kembali ke Skill Coach
      </Link>
      <h1 className="mt-7 text-3xl font-semibold tracking-tight sm:text-4xl">
        {title}
      </h1>
      <p className="mt-2 text-xs text-slate-500">
        Berlaku mulai 2 Desember 2026 · {TERMS_VERSION} ·{" "}
        {PRIVACY_NOTICE_VERSION}
      </p>
      {!operator || !contact ? (
        <aside
          role="alert"
          className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-relaxed text-amber-950"
        >
          Identitas operator dan alamat kontak privasi belum dikonfigurasi.
          Operator wajib mengisi VITE_OPERATOR_NAME dan VITE_PRIVACY_EMAIL
          sebelum membuka pendaftaran publik.
        </aside>
      ) : (
        <p className="mt-5 text-sm">
          Operator layanan: <strong>{operator}</strong>. Kontak privasi:{" "}
          <a className="text-[#5044B8] underline" href={`mailto:${contact}`}>
            {contact}
          </a>
          .
        </p>
      )}
      <div className="mt-8 space-y-7 text-sm leading-7">{children}</div>
      <footer className="mt-12 border-t border-stone-200 pt-5 text-sm">
        <Link to="/privacy" className="mr-5 text-[#5044B8] underline">
          Privasi
        </Link>
        <Link to="/terms" className="text-[#5044B8] underline">
          Ketentuan
        </Link>
      </footer>
    </main>
  );
}

export function TermsPage() {
  return (
    <LegalLayout title="Ketentuan Layanan">
      <section>
        <h2 className="font-semibold">1. Cakupan layanan</h2>
        <p>
          Skill Coach membantu pengguna menyimpan karya dan memperoleh masukan
          otomatis untuk belajar pada bidang desain UI, kode, dan tulisan.
          Masukan dihasilkan AI, dapat keliru atau tidak lengkap, dan bukan
          nasihat profesional, penilaian akademik resmi, atau jaminan hasil.
        </p>
      </section>
      <section>
        <h2 className="font-semibold">2. Kelayakan dan akun</h2>
        <p>
          Layanan ini untuk pengguna berusia minimal 18 tahun. Kamu bertanggung
          jawab menjaga kata sandi dan aktivitas akun. Jangan membagikan akses
          akun kepada orang lain. Jika belum berusia 18 tahun, jangan membuat
          akun sampai tersedia proses persetujuan orang tua/wali.
        </p>
      </section>
      <section>
        <h2 className="font-semibold">3. Karya dan pemrosesan AI</h2>
        <p>
          Kamu tetap memiliki hak atas karya yang kamu kirim. Kamu memberi izin
          terbatas kepada Skill Coach dan penyedia infrastrukturnya untuk
          menyimpan, memproses, serta mengembalikan karya dan hasil review demi
          menjalankan fitur yang kamu minta. Karya dikirim ke penyedia AI pihak
          ketiga untuk menghasilkan review. Jangan kirim kata sandi, kunci API,
          data pribadi orang lain, rahasia perusahaan, atau materi yang tidak
          berhak kamu gunakan.
        </p>
      </section>
      <section>
        <h2 className="font-semibold">4. Visibilitas dan konten</h2>
        <p>
          Proyek bersifat privat secara default. Jika kamu mengubah proyek
          menjadi publik, informasi proyek dan hasil review yang ditampilkan
          dapat dilihat melalui halaman portofolio publik. Pastikan kamu
          memiliki hak untuk membagikannya. Kami dapat membatasi konten yang
          melanggar hukum atau merugikan pihak lain; gunakan kontak privasi
          untuk melaporkan konten.
        </p>
      </section>
      <section>
        <h2 className="font-semibold">5. Paket kuota dan pembayaran</h2>
        <p>
          Paket review dibayar satu kali melalui QRIS atau transfer ke rekening
          yang ditampilkan pada pesanan. Masukkan nominal yang tertera dengan
          tepat. Kuota ditambahkan setelah pembayaran cocok dengan transaksi
          GoPay Merchant atau mutasi rekening dan tidak ikut reset bulanan.
          Kuota terikat pada akun dan tidak dapat dipindahtangankan. Untuk
          pertanyaan transaksi atau pengembalian dana, hubungi operator melalui
          kontak di halaman ini.
        </p>
      </section>
      <section>
        <h2 className="font-semibold">6. Penghapusan dan perubahan layanan</h2>
        <p>
          Kamu dapat mengekspor atau menghapus akun melalui Pengaturan.
          Permintaan penghapusan mungkin tertunda sampai review yang sedang
          berjalan selesai dan file di penyimpanan berhasil dihapus. Kami dapat
          memperbarui ketentuan; perubahan material akan memerlukan
          pemberitahuan dan persetujuan baru.
        </p>
      </section>
      <section>
        <h2 className="font-semibold">7. Hukum dan pengaduan</h2>
        <p>
          Ketentuan ini tunduk pada hukum Republik Indonesia. Sampaikan
          pertanyaan, permintaan, atau pengaduan melalui kontak operator yang
          tercantum di atas. Ketentuan ini perlu ditinjau penasihat hukum
          sebelum peluncuran komersial.
        </p>
      </section>
    </LegalLayout>
  );
}

export function PrivacyPage() {
  return (
    <LegalLayout title="Pemberitahuan Privasi">
      <section>
        <h2 className="font-semibold">1. Data yang diproses</h2>
        <p>
          Kami memproses email, nama tampilan, nama pengguna, kata sandi dalam
          bentuk hash, preferensi belajar, proyek, file atau teks karya, review
          AI, kuota, dan umpan balik. Log operasional dapat mencakup waktu
          permintaan, status, dan ID permintaan untuk keamanan serta pemecahan
          masalah; jangan mencatat isi kata sandi atau token. Jika kamu memilih
          Google, kami menerima email terverifikasi, nama, dan ID akun Google
          stabil untuk membuat atau menghubungkan sesi masuk. Untuk pembelian
          kuota manual, kami juga menyimpan paket, nominal, status pesanan, nama
          pengirim, nomor referensi transfer, serta catatan konfirmasi admin.
        </p>
      </section>
      <section>
        <h2 className="font-semibold">2. Tujuan dan dasar pemrosesan</h2>
        <p>
          Data digunakan untuk membuat akun, menyimpan karya, menjalankan review
          yang kamu minta, menjaga keamanan layanan, mengelola kuota, dan
          mencocokkan transfer manual sebelum memberi kuota. Persetujuan
          Ketentuan dan pemberitahuan privasi dicatat bersama versinya dan waktu
          persetujuan. Kamu dapat menarik persetujuan dengan menghapus akun,
          dengan tetap memperhatikan kewajiban hukum yang berlaku.
        </p>
      </section>
      <section>
        <h2 className="font-semibold">
          3. Penerima dan pemrosesan lintas negara
        </h2>
        <p>
          Untuk menjalankan layanan, data dapat diproses oleh penyedia database
          (Supabase/PostgreSQL sesuai konfigurasi), penyimpanan berkas
          Cloudflare R2, hosting API Railway, hosting web Vercel, Google
          Identity Services untuk autentikasi, Brevo untuk mengirim email
          verifikasi akun, serta Nebius Token Factory untuk review AI. Untuk
          mengirim verifikasi, alamat email dan nama tampilan diteruskan ke
          Brevo. Karya yang dikirim untuk direview diteruskan ke penyedia AI.
          Lokasi pemrosesan mengikuti konfigurasi deployment dan penyedia;
          operator harus memastikan dasar, perlindungan, dan pemberitahuan
          transfer lintas negara sesuai UU Pelindungan Data Pribadi sebelum
          peluncuran.
        </p>
      </section>
      <section>
        <h2 className="font-semibold">4. Publikasi dan masa simpan</h2>
        <p>
          Konten privat hanya tersedia melalui akun. Jika kamu memilih
          visibilitas publik, data proyek/review yang ditampilkan tersedia di
          halaman portofolio sampai visibilitas diubah atau akun dihapus. Data
          akun, termasuk riwayat pesanan, dihapus saat permintaan penghapusan
          berhasil. Salinan cadangan dan log penyedia dapat memiliki siklus
          retensi tersendiri; operator perlu mengisi periode aktual berdasarkan
          kontrak dan konfigurasi vendor.
        </p>
      </section>
      <section>
        <h2 className="font-semibold">5. Keamanan dan hak pengguna</h2>
        <p>
          Kami menerapkan kontrol seperti hash kata sandi, sesi berumur
          terbatas, proyek privat secara default, dan URL file bertanda tangan
          yang kedaluwarsa. Tidak ada sistem yang dapat menjamin keamanan
          mutlak. Kamu dapat meminta akses/salinan, koreksi, penghapusan,
          pembatasan, atau menyampaikan keberatan melalui kontak operator. Fitur
          ekspor dan hapus akun tersedia di Pengaturan.
        </p>
      </section>
      <section>
        <h2 className="font-semibold">6. Anak dan pembaruan</h2>
        <p>
          Pendaftaran saat ini dibatasi untuk orang berusia 18 tahun atau lebih
          karena alur persetujuan orang tua/wali belum tersedia. Pemberitahuan
          ini dapat diperbarui; versi dan tanggal perubahan akan ditampilkan di
          halaman ini.
        </p>
      </section>
    </LegalLayout>
  );
}
