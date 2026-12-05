import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { DeleteAccountInput } from "@skill-coach/shared";
import { Check, ChevronDown, Download, LogOut, Trash2 } from "lucide-react";
import {
  useLogout,
  useProfile,
  useUpdateProfile,
  useDeleteAccount,
  useLinkGoogleAccount,
  downloadAccountExport,
} from "../api";
import { card } from "../components/landing/shared";
import { GoogleAuthButton } from "../components/auth/GoogleAuthButton";
import { Button } from "../components/ui/button";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { getUserErrorMessage } from "../lib/errors";

type FieldKey = "UI_UX" | "SOFTWARE_ENGINEERING" | "WRITING";
type LevelKey = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
type ToneKey = "FRIENDLY" | "STANDARD" | "BLUNT";

const toneLabels: Record<ToneKey, string> = {
  FRIENDLY: "Ramah",
  STANDARD: "Standar",
  BLUNT: "Tegas",
};

const toneExamples: Record<ToneKey, string> = {
  FRIENDLY: "Hangat, mendukung, dan mengajak.",
  STANDARD: "Jelas, objektif, dan langsung.",
  BLUNT: "Lugas dan berorientasi tindakan.",
};

const inputClass =
  "w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-[#5044B8]";

export default function SettingsPage() {
  const navigate = useNavigate();
  const profileQuery = useProfile();
  const { data: profile, isLoading, isError } = profileQuery;
  const updateProfile = useUpdateProfile();
  const deleteAccount = useDeleteAccount();
  const linkGoogle = useLinkGoogleAccount();
  const { logout } = useLogout();
  const [displayName, setDisplayName] = useState("");
  const [skillField, setSkillField] = useState<FieldKey>("UI_UX");
  const [level, setLevel] = useState<LevelKey>("BEGINNER");
  const [tone, setTone] = useState<ToneKey>("STANDARD");
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [exporting, setExporting] = useState(false);
  const [accountError, setAccountError] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [deletePhrase, setDeletePhrase] = useState("");
  const [googleLinkError, setGoogleLinkError] = useState("");

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName);
    if (profile.skillField) setSkillField(profile.skillField);
    if (profile.level === "INTERMEDIATE" || profile.level === "ADVANCED") {
      setLevel(profile.level);
    } else {
      setLevel("BEGINNER");
    }
    setTone(profile.critiqueTone);
  }, [profile]);

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault();
    setSaved(false);
    setSaveError("");
    try {
      await updateProfile.mutateAsync({
        displayName: displayName.trim(),
        skillField,
        level,
        critiqueTone: tone,
      });
      setSaved(true);
    } catch (error) {
      setSaveError(getUserErrorMessage(error, "Perubahan profil gagal disimpan."));
    }
  }

  function signOut() {
    logout();
    navigate("/");
  }

  async function exportData() {
    setAccountError("");
    setExporting(true);
    try {
      const data = await downloadAccountExport();
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
      );
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "skill-coach-data-export.json";
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setAccountError(getUserErrorMessage(error, "Ekspor data gagal. Coba lagi."));
    } finally {
      setExporting(false);
    }
  }

  async function removeAccount(confirmation: DeleteAccountInput) {
    setAccountError("");
    try {
      await deleteAccount.mutateAsync(confirmation);
      navigate("/");
    } catch (error) {
      setAccountError(getUserErrorMessage(error, "Penghapusan akun gagal. Coba lagi."));
    }
  }

  async function connectGoogle(credential: string) {
    setGoogleLinkError("");
    try {
      await linkGoogle.mutateAsync(credential);
    } catch (error) {
      setGoogleLinkError(getUserErrorMessage(error, "Google gagal dihubungkan. Coba lagi."));
    }
  }

  async function removeAccountWithGoogle(credential: string) {
    if (deletePhrase !== "HAPUS AKUN") {
      setAccountError("Ketik HAPUS AKUN sebelum mengonfirmasi penghapusan.");
      return;
    }
    await removeAccount({ method: "google", credential });
  }

  if (isLoading) {
    return (
      <div className={`${card} p-8 text-sm text-slate-600`}>
        Memuat pengaturan…
      </div>
    );
  }

  if (isError || !profile) {
    return (
      <div className={`${card} p-6 sm:p-8`}>
        <ErrorAlert
          message={getUserErrorMessage(profileQuery.error, "Pengaturan profil tidak dapat dimuat.")}
          onRetry={() => void profileQuery.refetch()}
        />
      </div>
    );
  }

  const initials = profile.displayName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      data-theme="skillcoach"
      className="mx-auto max-w-4xl space-y-7 pb-10 sm:space-y-8"
    >
      <header>
        <p className="text-[11px] font-bold uppercase tracking-[0.09em] text-[#5044B8]">
          PROFIL DAN PREFERENSI
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-slate-900 sm:text-4xl">
          Pengaturan akun
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Atur informasi profil dan cara mentor memberi masukan.
        </p>
      </header>

      <form onSubmit={saveProfile} className="space-y-6">
        <section className={`${card} p-4 sm:p-8`}>
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-full bg-[#EFECFA] text-sm font-bold text-[#5044B8]">
              {initials || "SC"}
            </span>
            <div>
              <h2 className="font-semibold text-slate-900">Profil kamu</h2>
              <p className="text-xs text-slate-500">
                Username: @{profile.username}
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-slate-900">
              Nama tampilan
              <input
                required
                maxLength={100}
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                className={`${inputClass} mt-2`}
              />
            </label>
            <label className="block text-xs font-semibold text-slate-900">
              Email
              <input
                value={profile.email}
                readOnly
                className={`${inputClass} mt-2 bg-stone-50 text-slate-500`}
              />
            </label>
          </div>
        </section>

        <section className={`${card} space-y-6 p-4 sm:p-8`}>
          <div>
            <h2 className="font-semibold text-slate-900">Preferensi belajar</h2>
            <p className="mt-1 text-xs text-slate-500">
              Preferensi ini dipakai saat menyiapkan review karya.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-slate-900">
              Bidang utama
              <span className="relative mt-2 block">
                <select
                  value={skillField}
                  onChange={(event) =>
                    setSkillField(event.target.value as FieldKey)
                  }
                  className={`${inputClass} appearance-none pr-10`}
                >
                  <option value="UI_UX">Desain UI</option>
                  <option value="SOFTWARE_ENGINEERING">Kode</option>
                  <option value="WRITING">Teks dan esai</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
              </span>
            </label>

            <label className="block text-xs font-semibold text-slate-900">
              Level
              <span className="relative mt-2 block">
                <select
                  value={level}
                  onChange={(event) => setLevel(event.target.value as LevelKey)}
                  className={`${inputClass} appearance-none pr-10`}
                >
                  <option value="BEGINNER">Pemula</option>
                  <option value="INTERMEDIATE">Menengah</option>
                  <option value="ADVANCED">Lanjutan</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
              </span>
            </label>
          </div>

          <fieldset>
            <legend className="text-xs font-semibold text-slate-900">
              Nada mentor
            </legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {(Object.keys(toneLabels) as ToneKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={tone === key}
                  onClick={() => setTone(key)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold ${
                    tone === key
                      ? "bg-[#EFECFA] text-[#5044B8]"
                      : "bg-stone-100 text-slate-600 hover:bg-stone-200"
                  }`}
                >
                  {toneLabels[key]}
                </button>
              ))}
            </div>
            <p className="mt-3 text-xs text-slate-600">{toneExamples[tone]}</p>
          </fieldset>
        </section>

        <section className={`${card} space-y-4 p-4 sm:p-8`}>
          <div>
            <h2 className="font-semibold text-slate-900">
              Metode masuk Google
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Hubungkan setelah masuk ke akun ini agar login Google berikutnya
              memakai akun Skill Coach yang sama.
            </p>
          </div>
          {profile.hasGoogleLogin ? (
            <p role="status" className="text-sm font-medium text-green-800">
              Google sudah terhubung ke akun ini.
            </p>
          ) : (
            <GoogleAuthButton
              onCredential={connectGoogle}
              disabled={linkGoogle.isPending}
            />
          )}
          {googleLinkError && (
            <ErrorAlert message={googleLinkError} compact />
          )}
        </section>

        <section
          className={`${card} flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6`}
        >
          <div>
            <h2 className="font-semibold text-slate-900">
              Visibilitas portofolio
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Pilih proyek publik atau privat dari halaman kelola portofolio.
            </p>
          </div>
          <Link
            to="/portfolio"
            className="text-sm font-semibold text-[#5044B8] hover:underline"
          >
            Kelola portofolio →
          </Link>
        </section>

        <section className={`${card} space-y-5 p-4 sm:p-8`}>
          <div>
            <h2 className="font-semibold text-slate-900">Data dan privasi</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Unduh salinan data akun atau hapus akun beserta karya dan file
              yang tersimpan.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={exportData}
              disabled={exporting}
              className="inline-flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#5044B8] disabled:opacity-60"
            >
              <Download className="size-4" />{" "}
              {exporting ? "Menyiapkan ekspor..." : "Unduh data saya"}
            </button>
            <a
              href="/privacy"
              className="self-center text-sm font-semibold text-[#5044B8] underline"
            >
              Pemberitahuan privasi
            </a>
          </div>
          <div className="rounded-xl border border-red-200 bg-red-50/50 p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-red-800">
              <Trash2 className="size-4" /> Hapus akun
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Aksi ini permanen. Selesaikan review yang masih berjalan terlebih
              dahulu. Penghapusan menunggu sampai berkas penyimpanan berhasil
              dihapus.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {profile.hasPassword && (
                <input
                  aria-label="Kata sandi untuk konfirmasi"
                  type="password"
                  autoComplete="current-password"
                  value={deletePassword}
                  onChange={(event) => setDeletePassword(event.target.value)}
                  placeholder="Kata sandi akun"
                  className={inputClass}
                />
              )}
              <input
                aria-label="Ketik HAPUS AKUN"
                value={deletePhrase}
                onChange={(event) => setDeletePhrase(event.target.value)}
                placeholder="Ketik HAPUS AKUN"
                className={inputClass}
              />
            </div>
            <button
              type="button"
              onClick={() =>
                void removeAccount({
                  method: "password",
                  password: deletePassword,
                })
              }
              disabled={
                deleteAccount.isPending ||
                !profile.hasPassword ||
                !deletePassword ||
                deletePhrase !== "HAPUS AKUN"
              }
              className="mt-3 rounded-lg bg-red-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {deleteAccount.isPending
                ? "Menghapus akun..."
                : "Hapus akun dengan kata sandi"}
            </button>
            {profile.hasGoogleLogin && (
              <div className="mt-4 border-t border-red-200 pt-4">
                <p className="mb-3 text-xs leading-relaxed text-slate-600">
                  Atau konfirmasi memakai akun Google yang sudah terhubung.
                  Kamu tetap perlu mengetik <strong>HAPUS AKUN</strong> di atas.
                </p>
                <GoogleAuthButton
                  onCredential={removeAccountWithGoogle}
                  disabled={deleteAccount.isPending}
                />
              </div>
            )}
          </div>
          {accountError && (
            <ErrorAlert message={accountError} compact />
          )}
        </section>

        {saved && (
          <p
            role="status"
            className="flex items-center gap-2 text-sm text-green-800"
          >
            <Check className="size-4" /> Perubahan berhasil disimpan.
          </p>
        )}
        {saveError && (
          <ErrorAlert message={saveError} compact />
        )}
        <div className="flex flex-wrap gap-3">
          <Button
            type="submit"
            size="lg"
            disabled={updateProfile.isPending}
            className="h-12 w-full rounded-xl px-6 text-sm font-semibold sm:w-auto"
          >
            {updateProfile.isPending ? "Menyimpan…" : "Simpan perubahan"}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={signOut}
            className="h-12 w-full rounded-xl sm:w-auto"
          >
            <LogOut className="size-4" /> Keluar
          </Button>
        </div>
      </form>
    </div>
  );
}
