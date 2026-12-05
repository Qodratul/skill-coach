import { ApiError } from "../api/client";

const apiMessages: Record<string, string> = {
  ADMIN_ACCESS_REQUIRED: "Akun ini tidak memiliki akses ke halaman admin.",
  DATABASE_UNAVAILABLE:
    "Layanan sedang tidak dapat terhubung ke data akun. Coba lagi beberapa saat lagi.",
  EMAIL_NOT_VERIFIED:
    "Email akunmu belum diverifikasi. Buka email verifikasi atau minta tautan baru.",
  EMAIL_VERIFICATION_UNAVAILABLE:
    "Pendaftaran email sedang tidak tersedia. Silakan coba lagi nanti.",
  GOOGLE_ACCOUNT_LINKED:
    "Akun Google ini sudah terhubung ke akun Skill Coach lain.",
  GOOGLE_ACCOUNT_MISMATCH:
    "Akun Google lain sudah terhubung ke akun ini.",
  GOOGLE_AUTH_UNAVAILABLE:
    "Login Google sedang tidak tersedia. Coba gunakan email atau coba lagi nanti.",
  GOOGLE_KEY_UNAVAILABLE:
    "Layanan verifikasi Google sedang bermasalah. Coba lagi sebentar lagi.",
  GOOGLE_LINK_REQUIRED:
    "Email Google ini sudah terdaftar. Masuk dengan metode lama, lalu hubungkan Google di Pengaturan.",
  GOOGLE_REGISTRATION_REQUIRES_CONSENT:
    "Untuk membuat akun, setujui Ketentuan, Pemberitahuan Privasi, dan konfirmasi usia di halaman daftar.",
  INVALID_CREDENTIALS: "Email atau kata sandi tidak sesuai.",
  INVALID_FILE_REFERENCE:
    "Berkas ini tidak dapat diproses dengan aman. Hubungi dukungan jika masalah berlanjut.",
  INVALID_GOOGLE_CREDENTIAL:
    "Konfirmasi Google tidak berhasil. Pilih akun yang terhubung lalu coba lagi.",
  INVALID_ORIGIN:
    "Permintaan ditolak karena alamat aplikasi tidak cocok. Muat ulang halaman lalu coba lagi.",
  INVALID_QRIS_FILE:
    "File QRIS tidak sesuai. Pilih gambar PNG, JPG, atau WEBP maksimal 2 MB.",
  INVALID_REFRESH_TOKEN:
    "Sesi login sudah berakhir. Masuk kembali untuk melanjutkan.",
  INVALID_RESPONSE:
    "Server mengirim jawaban yang tidak dapat dibaca. Coba lagi beberapa saat.",
  INVALID_STATE:
    "Status data sudah berubah. Muat ulang halaman lalu coba lagi.",
  INVALID_VERIFICATION_TOKEN:
    "Tautan verifikasi tidak valid atau sudah kedaluwarsa. Minta tautan baru dari halaman masuk.",
  LEGAL_CONTACT_UNCONFIGURED:
    "Pendaftaran akun baru belum tersedia karena informasi kontak pengelola belum disiapkan.",
  NETWORK_ERROR:
    "Tidak dapat terhubung ke layanan. Periksa koneksi internet lalu coba lagi.",
  NOT_FOUND: "Data yang dicari tidak ditemukan atau sudah dihapus.",
  PACKAGE_NOT_FOUND: "Paket kuota ini sudah tidak tersedia. Muat ulang halaman.",
  PAYMENT_METHOD_REQUIRED:
    "Atur QRIS atau lengkapi rekening sebelum menyimpan metode pembayaran.",
  PAYMENT_NOT_CONFIGURED:
    "Metode pembayaran belum tersedia. Silakan hubungi pengelola.",
  PREVIEW_NOT_FOUND: "Pratinjau file ini tidak tersedia.",
  PURCHASE_NOT_CONFIRMABLE:
    "Pesanan belum melaporkan pembayaran atau sudah diproses.",
  PURCHASE_NOT_FOUND: "Pesanan tidak ditemukan atau sudah diproses.",
  PURCHASE_NOT_REJECTABLE: "Pesanan sudah diproses dan tidak dapat ditolak lagi.",
  PURCHASE_RACE: "Pesanan sedang diproses admin lain. Muat ulang daftar pesanan.",
  QUEUE_UNAVAILABLE:
    "Review belum bisa dimulai karena antrean sedang bermasalah. Kuota sudah dikembalikan; coba lagi nanti.",
  QUOTA_EXCEEDED:
    "Kuota review sudah habis. Tunggu reset kuota atau tambahkan paket review.",
  REVIEW_RETRY_LIMIT:
    "Batas percobaan ulang untuk versi ini sudah tercapai. Buat versi baru atau hubungi dukungan.",
  REVIEW_IN_PROGRESS:
    "Tunggu sampai review yang sedang berjalan selesai, lalu coba lagi.",
  STORAGE_UNAVAILABLE:
    "Penyimpanan file sedang tidak tersedia. Coba lagi nanti.",
  TOO_MANY_PENDING_PURCHASES:
    "Kamu masih memiliki tiga pesanan yang menunggu. Selesaikan atau hubungi dukungan terlebih dahulu.",
  UNHEALTHY:
    "Layanan sedang mengalami gangguan. Coba lagi beberapa saat lagi.",
  UNAUTHORIZED: "Sesi login sudah berakhir. Masuk kembali untuk melanjutkan.",
  VALIDATION_ERROR:
    "Ada isian yang belum sesuai. Periksa kembali data yang kamu masukkan.",
};

function statusMessage(status: number, fallback?: string) {
  if (status === 401) return "Sesi login sudah berakhir. Masuk kembali untuk melanjutkan.";
  if (status === 403) return "Kamu tidak memiliki izin untuk melakukan tindakan ini.";
  if (status === 404) return "Data yang dicari tidak ditemukan atau sudah dihapus.";
  if (status === 409) return "Data sudah berubah. Muat ulang halaman lalu coba lagi.";
  if (status === 413) return "Ukuran file atau data terlalu besar.";
  if (status === 422) return "Ada isian yang belum sesuai. Periksa kembali data yang kamu masukkan.";
  if (status === 429) return "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.";
  if (status >= 500) return "Layanan sedang mengalami gangguan. Coba lagi beberapa saat lagi.";
  return fallback ?? "Permintaan belum dapat diproses. Periksa data lalu coba lagi.";
}

export function getUserErrorMessage(
  error: unknown,
  fallback = "Terjadi kendala. Coba lagi beberapa saat lagi.",
): string {
  if (error instanceof ApiError) {
    return apiMessages[error.code] ?? statusMessage(error.status, fallback);
  }

  if (error instanceof DOMException && error.name === "AbortError") {
    return "Permintaan dibatalkan.";
  }

  if (error instanceof TypeError || (error instanceof Error && /failed to fetch|networkerror|load failed/i.test(error.message))) {
    return apiMessages.NETWORK_ERROR;
  }

  if (error instanceof Error && error.message.trim()) return error.message;
  return fallback;
}
