import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Globe,
  LayoutGrid,
  Lock,
  Plus,
  TriangleRight,
  PanelsTopLeft,
  Code2,
  NotebookPen,
} from "lucide-react";
import type { Project, Version } from "@skill-coach/shared";
import { useProfile, useProgress, useProjects, useQuota } from "../api";
import { getUserErrorMessage } from "../lib/errors";
import { CoffeePreview, card } from "../components/landing/shared";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { Button } from "../components/ui/button";
import { Skeleton } from "../components/ui/skeleton";

export type Kind = Project["skillType"];
export type Item = {
  id: string;
  goal?: string;
  none?: boolean;
  ts?: number;
  kind: Kind;
  title: string;
  isPublic: boolean;
  score: number | null;
  delta: number | null;
  versions: number;
  date: string;
  done: boolean;
  versionNo: number;
};

export const kindMeta: Record<
  Kind,
  { label: string; Icon: typeof PanelsTopLeft }
> = {
  UI: { label: "Desain UI", Icon: PanelsTopLeft },
  CODE: { label: "Kode", Icon: Code2 },
  ESSAY: { label: "Teks & esai", Icon: NotebookPen },
};
const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
const avg = (scores?: Record<string, number>) => {
  const v = Object.values(scores ?? {});
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
};
const latest = (versions?: Version[]) =>
  versions?.reduce<Version | undefined>(
    (a, b) => (!a || b.versionNumber > a.versionNumber ? b : a),
    undefined,
  );

export function toItem(p: Project): Item {
  const v = latest(p.versions);
  const score = avg(v?.review?.scores);
  const deltas = Object.values(v?.review?.comparison?.score_delta ?? {});
  return {
    id: p.id,
    goal: p.goal ?? p.description ?? "",
    none: !v,
    ts: Date.parse(v?.createdAt ?? p.createdAt),
    kind: p.skillType,
    title: p.title,
    isPublic: p.visibility.toUpperCase() === "PUBLIC",
    score,
    delta: deltas.length
      ? deltas.reduce((a, b) => a + b, 0) / deltas.length
      : null,
    versions: p._count?.versions ?? p.versions?.length ?? 1,
    date: fmtDate(v?.createdAt ?? p.createdAt),
    done: v?.status === "done",
    versionNo: v?.versionNumber ?? 1,
  };
}

export default function DashboardPage() {
  const { data: profile } = useProfile();
  const { data: quota } = useQuota();
  const projects = useProjects();
  const real = (projects.data?.pages.flatMap((p) => p.items) ?? [])
    .slice(0, 3)
    .map(toItem);
  const items = real;

  const uiProject = real.find((i) => i.kind === "UI");
  const progress = useProgress(uiProject?.id ?? "");
  const realSeries = (progress.data ?? [])
    .map((p) => avg(p.scores))
    .filter((s): s is number => s !== null);
  const series = realSeries;
  const first = series[0],
    last = series.at(-1);

  const reset = quota
    ? new Date(quota.resetAt).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : null;
  const name = profile?.displayName?.split(" ")[0] ?? "teman";
  const today = new Date()
    .toLocaleDateString("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    })
    .toUpperCase();
  const next = items.find((item) => item.done) ?? items[0];
  const activity = items.filter((i) => i.done);
  const hasPublic = items.some((i) => i.isPublic);

  return (
    <div data-theme="skillcoach" className="space-y-7 pb-8 sm:space-y-8">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row">
        <div>
          <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.09em] text-[#5044B8]">
            {today}
          </p>
          <h1 className="mb-2 max-w-3xl text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
            Halo, {name}. Teruskan langkahmu.
          </h1>
          <p className="text-sm text-slate-600">
            Revisi kecil hari ini, bekal baru untuk karya berikutnya.
          </p>
        </div>
        <Button
          size="lg"
          className="h-11 w-full rounded-xl sm:w-auto"
          render={<Link to="/projects/new" />}
        >
          <Plus className="size-4" />
          Unggah karya
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl bg-[#EFECFA] p-5 sm:p-8">
            <p className="mb-5 text-[11px] font-bold uppercase tracking-[0.09em] text-[#5044B8]">
              Langkah kecil berikutnya
            </p>
            {next ? (
              <>
                <h2 className="mb-4 max-w-xl text-2xl font-semibold leading-snug tracking-[-0.02em]">
                  {next.done
                    ? "Review terbaru siap kamu lanjutkan."
                    : "Review karyamu sedang diproses."}
                </h2>
                <p className="mb-6 max-w-xl text-sm leading-relaxed text-slate-600">
                  {next.title} · versi {next.versionNo}
                </p>
                <Link
                  to={`/projects/${next.id}`}
                  className="inline-flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#5044B8] hover:bg-indigo-50"
                >
                  Buka proyek
                  <ArrowRight className="size-4" />
                </Link>
              </>
            ) : (
              <>
                <h2 className="mb-4 max-w-xl text-2xl font-semibold leading-snug tracking-[-0.02em]">
                  Mulai dari karya pertamamu.
                </h2>
                <p className="mb-6 max-w-xl text-sm leading-relaxed text-slate-600">
                  Buat proyek, kirim karya, lalu dapatkan masukan yang bisa kamu
                  tindaklanjuti.
                </p>
                <Link
                  to="/projects/new"
                  className="inline-flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#5044B8] hover:bg-indigo-50"
                >
                  Buat proyek
                  <ArrowRight className="size-4" />
                </Link>
              </>
            )}
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <div className={`${card} p-6`}>
              <p className="mb-4 text-xs text-slate-600">
                Kuota review bulan ini
              </p>
              {quota ? (
                <>
                  <p className="mb-4 text-3xl font-semibold tracking-[-0.02em]">
                    {quota.remaining} dari {quota.limit} tersisa
                  </p>
                  <div
                    className="mb-3 h-1.5 overflow-hidden rounded-full bg-[#E4E1F4]"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={quota.limit}
                    aria-valuenow={quota.remaining}
                  >
                    <div
                      className="h-full rounded-full bg-[#5044B8]"
                      style={{
                        width: `${quota.limit ? Math.min(100, (quota.remaining / quota.limit) * 100) : 0}%`,
                      }}
                    />
                  </div>
                  <p className="text-xs text-slate-600">
                    {quota.used} digunakan · Reset {reset}
                  </p>
                  <p className="mt-2 text-xs font-medium text-[#5044b8]">
                    {quota.purchasedCredits} kuota pembelian tersedia
                  </p>
                  <Link
                    to="/billing"
                    className="mt-3 inline-flex text-xs font-semibold text-[#5044b8] underline"
                  >
                    Lihat paket kuota
                  </Link>
                </>
              ) : (
                <p className="mb-4 text-sm text-slate-600">
                  Memuat informasi kuota review…
                </p>
              )}
            </div>
            <div className={`${card} p-6`}>
              <p className="mb-4 text-xs text-slate-600">Progres proyek UI</p>
              {first !== undefined && last !== undefined ? (
                <p className="mb-4 flex items-center gap-2 text-3xl font-semibold tracking-[-0.02em]">
                  <TriangleRight className="size-7 -rotate-90 fill-current" />
                  {last - first >= 0 ? "+" : ""}
                  {(last - first).toFixed(1)}
                </p>
              ) : (
                <p className="py-2 text-sm text-slate-600">
                  Selesaikan review dua versi untuk melihat perubahan skor.
                </p>
              )}
              {first !== undefined && last !== undefined && (
                <p className="text-xs leading-relaxed text-slate-600">
                  {first.toFixed(1)} → {last.toFixed(1)} sepanjang{" "}
                  {series.length} versi.
                </p>
              )}
            </div>
          </div>
        </div>

        <div className={`${card} p-5 sm:p-6`}>
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="text-base font-semibold">Perjalanan skormu</h2>
            <span className="text-xs text-slate-600">1–10</span>
          </div>
          {series.length ? (
            <ScoreChart series={series} />
          ) : (
            <p className="py-8 text-sm text-slate-600">
              Belum ada skor untuk ditampilkan.
            </p>
          )}
          <p className="mb-4 mt-4 text-xs text-slate-600">
            {uiProject?.title ?? "Pilih proyek UI untuk melihat progresnya."}
          </p>
          <p className="text-xs leading-relaxed text-slate-600">
            Skor membantu kamu membaca perkembangan, bukan mengejar
            kesempurnaan.
          </p>
        </div>
      </div>

      <section>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold tracking-[-0.02em] sm:text-2xl">
            Proyek terakhirmu
          </h2>
          <Link
            to="/projects"
            className="inline-flex min-h-10 items-center gap-1 text-sm font-medium text-[#5044B8] hover:underline"
          >
            Lihat semua
            <ArrowRight className="size-3" />
          </Link>
        </div>
        {projects.isLoading ? (
          <div className="grid gap-4 md:grid-cols-3" aria-label="Memuat proyek">
            {[0, 1, 2].map((item) => (
              <div key={item} className={`${card} space-y-4 p-4`}>
                <Skeleton className="h-44 rounded-xl" />
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-11 w-full rounded-xl" />
              </div>
            ))}
          </div>
        ) : projects.isError ? (
          <ErrorAlert
            message={getUserErrorMessage(projects.error, "Proyek belum dapat dimuat.")}
            onRetry={() => void projects.refetch()}
          />
        ) : items.length ? (
          <div className="grid gap-4 md:grid-cols-2 md:gap-6 lg:grid-cols-3">
            {items.map((i) => (
              <ProjectCard key={i.id} item={i} />
            ))}
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-stone-300 p-8 text-sm text-slate-600">
            Belum ada proyek. Mulai dengan membuat proyek pertama.
          </p>
        )}
      </section>

      <section className={`${card} p-5 sm:p-8`}>
        <h2 className="mb-5 text-xl font-semibold">Aktivitas review</h2>
        {activity.length === 0 ? (
          <p className="text-sm text-slate-600">Belum ada review selesai.</p>
        ) : (
          <ul className="divide-y divide-stone-100">
            {activity.map((i, n) => (
              <li
                key={i.id || n}
                className="flex items-center justify-between gap-4 py-3"
              >
                <div>
                  <p className="text-sm font-semibold">
                    {i.title} · v{i.versionNo}
                  </p>
                  <p className="text-xs text-slate-600">{i.date}</p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-800">
                  <CheckCircle2 className="size-3" />
                  Selesai
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl bg-[#EFECFA] p-5 sm:p-8">
        <LayoutGrid className="mb-4 size-5 text-[#5044B8]" />
        <h2 className="mb-3 text-2xl font-semibold tracking-[-0.02em]">
          Siapkan cerita portofoliomu
        </h2>
        <p className="mb-6 text-sm text-slate-600">
          {hasPublic ? "Satu proyek sudah publik. " : ""}Pilih karya yang
          memperlihatkan proses dan keputusan terbaikmu.
        </p>
        <Link
          to="/portfolio"
          className="inline-flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#5044B8] hover:bg-indigo-50"
        >
          Kelola portofolio
          <ArrowRight className="size-4" />
        </Link>
      </section>
    </div>
  );
}

function ScoreChart({ series }: { series: number[] }) {
  const y = (s: number) => 20 + ((10 - s) * 110) / 9;
  const x = (i: number) =>
    series.length === 1 ? 180 : 50 + (i * 260) / (series.length - 1);
  return (
    <svg
      viewBox="0 0 360 150"
      className="w-full"
      role="img"
      aria-label={`Grafik skor ${series.map((s, i) => `v${i + 1}: ${s.toFixed(1)}`).join(", ")}`}
    >
      {[10, 5, 1].map((v) => (
        <g key={v}>
          <line x1="30" x2="330" y1={y(v)} y2={y(v)} stroke="#d8d4ee" />
          <text x="6" y={y(v) + 4} fontSize="11" fill="#8880b8">
            {v}
          </text>
        </g>
      ))}
      <polyline
        points={series.map((s, i) => `${x(i)},${y(s)}`).join(" ")}
        fill="none"
        stroke="#5044b8"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {series.map((s, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(s)} r="4" fill="#5044b8" />
          <text
            x={x(i)}
            y={y(s) + (i === series.length - 1 ? -10 : 22)}
            fontSize="12"
            fontWeight="600"
            fill="#5044b8"
            textAnchor={i === series.length - 1 ? "end" : "start"}
          >
            {s.toFixed(1)} · v{i + 1}
          </text>
        </g>
      ))}
    </svg>
  );
}

const codeSnippet = `app.post("/tasks", (req, res) => {\n  const task = {\n    title: req.body.title\n  };\n  res.json(task);\n});`;

function Preview({ kind, versionNo }: { kind: Kind; versionNo: number }) {
  if (kind === "CODE")
    return (
      <div className="h-52 overflow-hidden rounded-lg bg-[#1E1D2B] p-5 text-slate-300">
        <Code2 className="mb-6 size-4" />
        <pre className="font-mono text-[10px] leading-relaxed">
          {codeSnippet}
        </pre>
      </div>
    );
  if (kind === "ESSAY")
    return (
      <div className="h-52 overflow-hidden rounded-lg bg-[#FFF1E5] p-5 text-slate-800">
        <NotebookPen className="mb-4 size-5" />
        <p className="text-base leading-relaxed">
          Kota yang ramah bukan hanya soal jalan yang lebar. Ia memberi ruang
          bagi setiap orang untuk bergerak.
        </p>
      </div>
    );
  return (
    <div className="relative h-52 overflow-hidden rounded-lg">
      <div className="origin-top-left scale-[0.62]" style={{ width: "161%" }}>
        <CoffeePreview />
      </div>
      <span className="absolute right-3 top-2 text-[9px] text-[#77796b]">
        v{versionNo}
      </span>
    </div>
  );
}

export function ProjectCard({ item }: { item: Item }) {
  const { label } = kindMeta[item.kind];
  const Vis = item.isPublic ? Globe : Lock;
  return (
    <article className={`${card} flex flex-col p-5`}>
      <Preview kind={item.kind} versionNo={item.versionNo} />
      <div className="mt-4 flex items-center justify-between">
        <span className="rounded-full bg-stone-100 px-3 py-1 text-[11px] font-medium text-slate-700">
          {label}
        </span>
        <span className="inline-flex items-center gap-1 text-[11px] text-slate-600">
          <Vis className="size-3" />
          {item.isPublic ? "Publik" : "Privat"}
        </span>
      </div>
      <h3 className="mb-4 mt-4 text-lg font-semibold">{item.title}</h3>
      <div className="mb-2 flex items-end justify-between">
        {item.score !== null ? (
          <p className="text-3xl font-semibold tracking-[-0.02em] text-[#5044B8]">
            {item.score.toFixed(1)}
            <span className="ml-1 text-xs font-normal text-slate-600">
              / 10
            </span>
          </p>
        ) : (
          <span />
        )}
        <p className="text-[11px] text-slate-600">
          {item.versions} versi · {item.date}
        </p>
      </div>
      <p className="mb-5 flex items-center gap-1 text-[11px] text-green-800">
        {item.done ? (
          <>
            <CheckCircle2 className="size-3" />
            Review selesai
          </>
        ) : (
          <span className="text-slate-600">Review diproses</span>
        )}
        {item.delta !== null && item.delta > 0 && (
          <>
            <span>·</span>
            <TriangleRight className="size-3 -rotate-90 fill-current" />
            naik +{item.delta.toFixed(1)}
          </>
        )}
      </p>
      <Link
        to={item.id ? `/projects/${item.id}` : "/projects"}
        className="mt-auto inline-flex items-center justify-center gap-2 rounded-lg border border-stone-200 py-3 text-sm font-semibold text-[#5044B8] hover:bg-indigo-50"
      >
        Buka proyek
        <ArrowRight className="size-4" />
      </Link>
    </article>
  );
}
