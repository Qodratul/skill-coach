import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, UploadCloud, X } from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import type { CreateProjectInput } from "@skill-coach/shared";
type SkillType = CreateProjectInput["skillType"];
import {
  createVersionRequest,
  isStoredArtifact,
  uploadArtifact,
  useCreateProject,
  useQuota,
} from "../api";
import { getUserErrorMessage } from "../lib/errors";
import { ErrorAlert } from "../components/ui/ErrorAlert";

const FIELDS: { value: SkillType; label: string }[] = [
  { value: "UI", label: "Desain UI" },
  { value: "CODE", label: "Kode" },
  { value: "ESSAY", label: "Teks & esai" },
];
const DEFAULT_TAB: Record<SkillType, "file" | "code" | "text"> = {
  UI: "file",
  CODE: "code",
  ESSAY: "text",
};
const ACCEPT = ".png,.jpg,.jpeg,.webp,.pdf,.docx,.js,.py,.html,.css,.txt,.md";
const MAX_BYTES = 5 * 1024 * 1024;
const LANGS = ["JavaScript", "TypeScript", "Python", "HTML/CSS", "Lainnya"];

export default function CreateProjectPage() {
  const navigate = useNavigate();
  const createProject = useCreateProject();
  const { data: quota } = useQuota();

  const [title, setTitle] = useState("");
  const [goal, setGoal] = useState("");
  const [skillType, setSkillType] = useState<SkillType>("UI");
  const [tab, setTab] = useState<"file" | "code" | "text">("file");
  const [lang, setLang] = useState(LANGS[0]);
  const [code, setCode] = useState("// Tempel kode kamu di sini\n");
  const [essay, setEssay] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileError, setFileError] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const pickSkill = (s: SkillType) => {
    setSkillType(s);
    setTab(DEFAULT_TAB[s]);
  };

  function pickFile(f: File | undefined) {
    if (!f) return;
    const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
    if (!ACCEPT.includes(ext))
      return setFileError("Jenis file tidak didukung.");
    if (f.size > MAX_BYTES) return setFileError("Ukuran file maksimal 5 MB.");
    setFileError("");
    setFile(f);
  }

  useEffect(() => {
    if (!file || !file.type.startsWith("image/")) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const hasWork = Boolean(
    file ||
    code.replace(/\/\/ Tempel kode kamu di sini\s*/g, "").trim() ||
    essay.trim(),
  );
  const busy = isSubmitting || createProject.isPending;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!title.trim()) return setError("Judul proyek wajib diisi.");
    if (!hasWork)
      return setError("Karya wajib diisi sebelum kamu meminta review.");
    setIsSubmitting(true);
    try {
      const project = await createProject.mutateAsync({
        title: title.trim(),
        description: goal.trim() || undefined,
        goal: goal.trim() || undefined,
        skillType,
      });
      const submission = file
        ? isStoredArtifact(file)
          ? await uploadArtifact(file)
          : { textContent: await file.text() }
        : {
            textContent: tab === "code" ? `Bahasa: ${lang}\n\n${code}` : essay,
          };
      await createVersionRequest(project.id, submission);
      navigate(`/projects/${project.id}`);
    } catch (err) {
      setError(getUserErrorMessage(err, "Gagal membuat proyek. Coba lagi."));
    } finally {
      setIsSubmitting(false);
    }
  }

  const inputCls =
    "w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#5044B8] focus:ring-2 focus:ring-[#5044B8]/20";
  const labelCls = "mb-2 block text-sm font-semibold text-slate-900";

  return (
    <form data-theme="skillcoach" onSubmit={submit} className="min-w-0">
      <p className="text-sm text-slate-500">
        <Link to="/projects" className="hover:text-[#5044B8]">
          Proyek
        </Link>{" "}
        / Buat proyek baru
      </p>
      <p className="mt-6 text-xs font-bold uppercase tracking-widest text-[#5044B8]">
        Mulai perjalanan baru
      </p>
      <h1 className="mt-2 max-w-3xl text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
        Bawa karya yang sedang kamu usahakan.
      </h1>
      <p className="mt-3 text-slate-600">
        Satu proyek untuk satu karya. Revisi berikutnya akan tersimpan sebagai
        versi baru di proyek ini.
      </p>

      <div className="mt-7 grid min-w-0 gap-5 sm:mt-8 sm:gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* 01 */}
          <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="text-lg font-bold text-slate-900">
              01 · Tentang proyek
            </h2>
            <div className="mt-5 space-y-5">
              <div>
                <label htmlFor="title" className={labelCls}>
                  Judul proyek
                </label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Landing page toko kopi"
                  className={`${inputCls} h-12`}
                />
              </div>
              <div>
                <label htmlFor="goal" className={labelCls}>
                  Tujuan atau deskripsi
                </label>
                <Textarea
                  id="goal"
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  rows={3}
                  placeholder="Membantu pengunjung menemukan menu dan suasana kedai kopi lokal…"
                  className={`${inputCls} min-h-28 resize-y`}
                />
                <p className="mt-1.5 text-xs text-slate-500">
                  Ceritakan siapa pembacanya dan apa yang ingin kamu capai.
                </p>
              </div>
              <div>
                <label htmlFor="skill" className={labelCls}>
                  Bidang karya
                </label>
                <select
                  id="skill"
                  value={skillType}
                  onChange={(e) => pickSkill(e.target.value as SkillType)}
                  className={`${inputCls} h-12`}
                >
                  {FIELDS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
                <div className="mt-2.5 flex gap-2">
                  {FIELDS.map((f) => (
                    <button
                      key={f.value}
                      type="button"
                      onClick={() => pickSkill(f.value)}
                      className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${skillType === f.value ? "bg-[#EFECFA] text-[#5044B8]" : "text-slate-500 hover:bg-stone-100"}`}
                    >
                      {skillType === f.value && <Check className="size-3.5" />}
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label htmlFor="vis" className={labelCls}>
                  Visibilitas proyek
                </label>
                <select id="vis" className={inputCls} disabled>
                  <option>Privat — hanya kamu yang dapat melihat</option>
                  <option>Publik — dapat dibagikan di portofolio</option>
                </select>
                <p className="mt-1.5 text-xs text-slate-500">
                  Kamu bisa mempublikasikannya nanti lewat Kelola portofolio.
                </p>
              </div>
            </div>
          </section>

          {/* 02 */}
          <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="text-lg font-bold text-slate-900">
              02 · Tambahkan karya v1
            </h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {(
                [
                  ["file", "Unggah file"],
                  ["code", "Tempel kode"],
                  ["text", "Tempel teks"],
                ] as const
              ).map(([v, l]) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setTab(v)}
                  className={`min-h-10 rounded-full px-4 py-2 text-xs font-semibold transition ${tab === v ? "bg-[#EFECFA] text-[#5044B8]" : "text-slate-500 hover:bg-stone-100"}`}
                >
                  {l}
                </button>
              ))}
            </div>

            {tab === "file" && (
              <div className="mt-4">
                <button
                  type="button"
                  aria-label="Pilih atau jatuhkan file karya untuk diunggah"
                  onClick={() => fileInput.current?.click()}
                  onDrop={(e) => {
                    e.preventDefault();
                    pickFile(e.dataTransfer.files[0]);
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  className="w-full cursor-pointer rounded-2xl border-2 border-dashed border-stone-300 bg-background px-4 py-9 text-center transition hover:border-[#5044B8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5044B8] sm:px-6 sm:py-10"
                >
                  <UploadCloud className="mx-auto size-8 text-slate-400" />
                  <p className="mt-3 text-sm font-medium text-slate-700">
                    Tarik file ke sini atau pilih dari perangkat kamu.
                  </p>
                  <span className="mt-4 inline-block rounded-xl bg-[#EFECFA] px-6 py-2.5 text-sm font-semibold text-[#5044B8]">
                    Pilih file
                  </span>
                </button>
                <input
                  ref={fileInput}
                  type="file"
                  accept={ACCEPT}
                  className="hidden"
                  onChange={(e) => pickFile(e.target.files?.[0])}
                />
                <p className="mt-2 text-xs text-slate-500">
                  Gambar: PNG, JPG, WEBP · Dokumen: PDF, DOCX · Kode: .js, .py,
                  .html, .css · Teks: .txt, .md. Maksimal 5 MB. Video tidak
                  didukung.
                </p>
                {fileError && (
                  <p className="mt-2 text-sm text-red-600">{fileError}</p>
                )}
                {file && (
                  <div className="mt-3 rounded-xl bg-stone-50 p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-slate-900">
                        {file.name}
                      </p>
                      <button
                        type="button"
                        onClick={() => setFile(null)}
                        className="flex items-center gap-1 text-xs text-slate-500 hover:text-red-600"
                      >
                        Hapus <X className="size-3.5" />
                      </button>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {(file.size / 1024 / 1024).toFixed(1)} MB · Siap diunggah
                    </p>
                    <p className="mt-1.5 flex items-center gap-1 text-xs text-emerald-600">
                      <Check className="size-3.5" /> Jenis dan ukuran file
                      sesuai
                    </p>
                  </div>
                )}
                {busy && file && (
                  <div className="mt-3">
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>Transfer file</span>
                      <span>…</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-stone-200">
                      <div className="h-full w-2/3 animate-pulse rounded-full bg-[#5044B8]" />
                    </div>
                    <p className="mt-1.5 text-xs text-slate-500">
                      Persentase hanya untuk unggahan file, bukan proses review
                      AI.
                    </p>
                  </div>
                )}
              </div>
            )}

            {tab === "code" && (
              <div className="mt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Alternatif input · Kode
                </p>
                <label htmlFor="lang" className={`${labelCls} mt-3`}>
                  Bahasa pemrograman
                </label>
                <select
                  id="lang"
                  value={lang}
                  onChange={(e) => setLang(e.target.value)}
                  className={inputCls}
                >
                  {LANGS.map((l) => (
                    <option key={l}>{l}</option>
                  ))}
                </select>
                {skillType !== "CODE" && (
                  <p className="mt-1.5 text-xs text-slate-500">
                    Pilih bidang Kode untuk menggunakan input ini.
                  </p>
                )}
                <Textarea
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  rows={6}
                  spellCheck={false}
                  className="mt-3 w-full rounded-xl border-0 bg-[#1E1D2B] p-4 font-mono text-sm text-stone-100 outline-none focus-visible:ring-2 focus-visible:ring-[#a9a0ff]"
                />
              </div>
            )}

            {tab === "text" && (
              <div className="mt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Alternatif input · Teks & esai
                </p>
                {skillType !== "ESSAY" && (
                  <p className="mt-2 text-xs text-slate-500">
                    Pilih bidang Teks & esai untuk menggunakan input ini.
                  </p>
                )}
                <Textarea
                  value={essay}
                  onChange={(e) => setEssay(e.target.value)}
                  rows={7}
                  placeholder={
                    "Tempel tulisan kamu di sini…\n\nSertakan judul dan pisahkan setiap paragraf agar referensi review mudah ditemukan."
                  }
                  className="mt-3 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] p-4 text-sm leading-relaxed outline-none transition focus:border-[#5044B8] focus:ring-2 focus:ring-[#5044B8]/20"
                />
                <p className="mt-1.5 text-xs text-slate-500">
                  Validasi: karya wajib diisi sebelum kamu meminta review.
                </p>
              </div>
            )}
          </section>

          {error && (
            <ErrorAlert message={error} compact />
          )}

          <p className="text-xs leading-relaxed text-slate-500">
            Dengan meminta review, karya atau file yang kamu kirim akan diproses
            oleh layanan AI pihak ketiga (Nebius) untuk menghasilkan masukan.
            Jangan kirim kata sandi, kunci API, atau data pribadi/rahasia milik
            orang lain.{" "}
            <Link
              to="/privacy"
              className="font-semibold text-[#5044B8] underline"
            >
              Pelajari pemrosesan data
            </Link>
            .
          </p>
          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <Button
              type="button"
              onClick={() => navigate("/projects")}
              disabled={busy}
              variant="outline"
              className="h-12 rounded-xl px-6 text-sm font-semibold text-slate-700"
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={busy}
              className="h-12 flex-1 rounded-xl px-6 text-sm font-semibold"
            >
              {busy ? "Memproses…" : "Buat proyek & minta review"}
            </Button>
          </div>
        </div>

        {/* Sidebar */}
        <aside className="space-y-6 lg:col-span-4 lg:sticky lg:top-8 lg:self-start">
          <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
            <h3 className="font-bold text-slate-900">Pratinjau karya</h3>
            {previewUrl ? (
              <>
                <img
                  src={previewUrl}
                  alt="Pratinjau karya"
                  className="mt-3 w-full rounded-xl border border-stone-200 object-cover"
                />
                <p className="mt-2 text-xs text-slate-500">
                  {file?.name} · contoh berkas
                </p>
              </>
            ) : code.replace(/\/\/ Tempel kode kamu di sini\s*/g, "").trim() &&
              tab === "code" ? (
              <pre className="mt-3 overflow-auto rounded-xl bg-[#1E1D2B] p-4 font-mono text-xs text-stone-100">
                {code}
              </pre>
            ) : essay.trim() && tab === "text" ? (
              <p className="mt-3 line-clamp-[12] whitespace-pre-wrap rounded-xl bg-[#FAF9F6] p-4 text-sm leading-relaxed text-slate-700">
                {essay}
              </p>
            ) : (
              <div className="mt-3 grid h-40 place-items-center rounded-xl bg-stone-50 text-sm text-slate-400">
                Pratinjau karya akan muncul di sini.
              </div>
            )}
          </section>

          <section className="rounded-2xl bg-[#EFECFA] p-5">
            <h3 className="font-bold text-slate-900">Sebelum meminta review</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-700">
              {[
                "Satu karya, satu tujuan yang jelas",
                "Tidak mengandung data pribadi sensitif",
                "Kamu punya hak atas karya ini",
              ].map((t) => (
                <li key={t} className="flex items-start gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-[#5044B8]" />
                  {t}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm font-medium text-[#5044B8]">
              {quota
                ? `${quota.remaining} bulanan + ${quota.purchasedCredits} kuota pembelian tersedia.`
                : "…"}{" "}
              Satu review akan digunakan setelah berhasil.
            </p>
          </section>
        </aside>
      </div>
    </form>
  );
}
