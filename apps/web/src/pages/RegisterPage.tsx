import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { RegisterInputSchema } from "@skill-coach/shared";
import { PRIVACY_NOTICE_VERSION, TERMS_VERSION } from "@skill-coach/shared";
import {
  useGoogleLogin,
  useRegister,
  useResendVerification,
} from "../api";
import { AuthLayout } from "../components/auth/AuthLayout";
import { PasswordField } from "../components/auth/PasswordField";
import { GoogleAuthButton } from "../components/auth/GoogleAuthButton";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { getUserErrorMessage } from "../lib/errors";

// shortcut: username is derived from email (not in the design), with a random suffix to dodge collisions; if it still conflicts the user just sees the submit error.
function deriveUsername(email: string) {
  const base =
    email
      .split("@")[0]
      .replace(/[^a-zA-Z0-9_]/g, "")
      .slice(0, 40) || "user";
  return `${base}${Math.floor(1000 + Math.random() * 9000)}`;
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const register = useRegister();
  const resend = useResendVerification();
  const googleLogin = useGoogleLogin();
  const legalContactReady =
    !import.meta.env.PROD ||
    Boolean(
      import.meta.env.VITE_OPERATOR_NAME?.trim() &&
      import.meta.env.VITE_PRIVACY_EMAIL?.trim(),
    );
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string>();
  const [legalAccepted, setLegalAccepted] = useState(false);
  const [googleError, setGoogleError] = useState("");
  const [registrationEmailSent, setRegistrationEmailSent] = useState<
    boolean | null
  >(null);
  const [resendMessage, setResendMessage] = useState("");

  async function handleGoogleCredential(credential: string) {
    setGoogleError("");
    if (!legalAccepted) {
      setGoogleError(
        "Centang persetujuan Ketentuan, Privasi, dan usia 18+ sebelum membuat akun.",
      );
      return;
    }
    try {
      const result = await googleLogin.mutateAsync({
        credential,
        termsVersion: TERMS_VERSION,
        privacyNoticeVersion: PRIVACY_NOTICE_VERSION,
        adultConfirmed: true,
      });
      navigate(result.isNewUser ? "/onboarding" : "/dashboard");
    } catch (error) {
      setGoogleError(
        getUserErrorMessage(error, "Gagal membuat akun dengan Google. Coba lagi."),
      );
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = RegisterInputSchema.safeParse({
      email,
      password,
      displayName,
      username: deriveUsername(email),
      termsVersion: TERMS_VERSION,
      privacyNoticeVersion: PRIVACY_NOTICE_VERSION,
      adultConfirmed: legalAccepted,
    });
    if (!parsed.success) {
      const issue = parsed.error.issues.find((i) => i.path[0] === "password");
      setPasswordError(
        issue
          ? "Kata sandi minimal 10 karakter dengan kombinasi huruf dan angka."
          : undefined,
      );
      return;
    }
    setPasswordError(undefined);
    try {
      const result = await register.mutateAsync(parsed.data);
      setRegistrationEmailSent(result.emailSent);
    } catch {
      // registration error (e.g. email already used) is reported below via register.error
    }
  }

  return (
    <AuthLayout>
      <div>
        <span className="mb-5 inline-block rounded-full bg-indigo-100 px-4 py-1.5 text-[11px] font-bold uppercase tracking-wide text-[#5044b8]">
          Ruang belajar personal kamu
        </span>
        <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.09em] text-[#6256aa]">
          Mulai dari satu karya
        </p>
        <h1 className="mb-4 max-w-xl text-3xl font-semibold leading-[1.1] tracking-[-0.03em] sm:text-5xl">
          Kamu tidak harus hebat untuk mulai.
        </h1>
        <p className="mb-8 text-slate-600">
          Simpan karya, pahami masukan, dan lihat sejauh apa kamu bertumbuh.
        </p>
        <div className="rounded-2xl bg-[#FFF1E5] p-5 sm:p-7">
          <span className="mb-4 block text-2xl" aria-hidden="true">
            🌱
          </span>
          <h2 className="mb-2 text-lg font-semibold">
            Setiap versi punya cerita.
          </h2>
          <p className="text-sm leading-relaxed text-slate-700">
            Mulai dengan karya yang kamu punya hari ini. Karyamu tetap privat
            sampai kamu memilih untuk membagikannya.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm sm:p-8">
        <h2 className="mb-1.5 text-2xl font-semibold">Buat akun kamu</h2>
        <p className="mb-6 text-sm text-slate-600">
          Satu langkah menuju kebiasaan belajar yang lebih terarah.
        </p>
        {registrationEmailSent !== null && (
          <div
            role="status"
            className="mb-5 rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-sm leading-relaxed text-indigo-950"
          >
            {registrationEmailSent ? (
              <>
                Akun dibuat. Buka email <strong>{email}</strong> dan klik tautan
                verifikasi sebelum masuk.
              </>
            ) : (
              <>
                Akun dibuat, tetapi email belum terkirim. Periksa alamat dan
                coba kirim ulang.
              </>
            )}
            <button
              type="button"
              disabled={resend.isPending}
              onClick={async () => {
                setResendMessage("");
                try {
                  await resend.mutateAsync(email);
                  setResendMessage(
                    "Jika akun tersebut belum diverifikasi, tautan baru akan dikirim. Periksa juga folder spam.",
                  );
                } catch {
                  setResendMessage(
                    "Email belum dapat dikirim. Coba lagi beberapa saat.",
                  );
                }
              }}
              className="mt-2 block font-semibold text-[#5044b8] underline disabled:opacity-60"
            >
              {resend.isPending
                ? "Mengirim..."
                : "Kirim ulang email verifikasi"}
            </button>
            {resendMessage && <p className="mt-2">{resendMessage}</p>}
            <Link
              to="/login"
              className="mt-2 block font-semibold text-[#5044b8] underline"
            >
              Ke halaman masuk
            </Link>
          </div>
        )}
        {!legalContactReady && (
          <p
            role="alert"
            className="mb-5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs leading-relaxed text-amber-950"
          >
            Pendaftaran belum dibuka karena identitas operator dan kontak
            privasi belum dikonfigurasi.
          </p>
        )}
        <GoogleAuthButton
          onCredential={handleGoogleCredential}
          disabled={
            !legalAccepted || !legalContactReady || googleLogin.isPending
          }
        />
        {googleError && (
          <ErrorAlert message={googleError} compact className="mt-3" />
        )}
        <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
          <span className="h-px flex-1 bg-stone-200" />
          atau daftar dengan email
          <span className="h-px flex-1 bg-stone-200" />
        </div>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="displayName"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Nama lengkap
            </label>
            <input
              id="displayName"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Rina Putri"
              required
              className="w-full rounded-lg border border-stone-200 bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-[#5044b8]/30"
            />
          </div>
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="rina@contoh.id"
              required
              className="w-full rounded-lg border border-stone-200 bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-[#5044b8]/30"
            />
          </div>
          <div>
            <PasswordField
              label="Kata sandi"
              value={password}
              onChange={setPassword}
              error={passwordError}
            />
            {!passwordError ? (
              <p className="mt-1.5 text-xs text-slate-500">
                Gunakan minimal 10 karakter dengan kombinasi huruf dan angka.
              </p>
            ) : null}
          </div>
          {register.error ? (
            <ErrorAlert
              message={getUserErrorMessage(register.error, "Gagal membuat akun. Coba lagi.")}
              compact
            />
          ) : null}
          <label className="flex items-start gap-3 text-xs leading-relaxed text-slate-600">
            <input
              type="checkbox"
              required
              checked={legalAccepted}
              onChange={(event) => setLegalAccepted(event.target.checked)}
              className="mt-0.5 accent-[#5044b8]"
            />
            <span>
              Saya berusia 18 tahun atau lebih, telah membaca dan menyetujui{" "}
              <Link
                to="/terms"
                className="font-semibold text-[#5044b8] underline"
              >
                Ketentuan Layanan
              </Link>{" "}
              serta memahami{" "}
              <Link
                to="/privacy"
                className="font-semibold text-[#5044b8] underline"
              >
                Pemberitahuan Privasi
              </Link>
              .
            </span>
          </label>
          <button
            type="submit"
            disabled={
              register.isPending || !legalContactReady || !legalAccepted
            }
            className="min-h-12 w-full rounded-xl bg-[#5044b8] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#403598] disabled:opacity-60"
          >
            {register.isPending ? "Memproses..." : "Buat akun"}
          </button>
          <p className="text-sm text-slate-700">
            Sudah punya akun?{" "}
            <Link
              to="/login"
              className="font-semibold text-[#5044b8] hover:underline"
            >
              Masuk →
            </Link>
          </p>
        </form>
      </div>
    </AuthLayout>
  );
}
