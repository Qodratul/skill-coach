import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDownToLine,
  ArrowRight,
  BadgeCheck,
  Banknote,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  CreditCard,
  LockKeyhole,
  LoaderCircle,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import { PRIVACY_NOTICE_VERSION, TERMS_VERSION } from "@skill-coach/shared";
import {
  useBillingOverview,
  useCreateQuotaPurchase,
  usePurchaseQris,
  useSubmitTransferDetails,
} from "../api";
import { getUserErrorMessage } from "../lib/errors";
import { Badge } from "../components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Skeleton } from "../components/ui/skeleton";
import { ErrorAlert } from "../components/ui/ErrorAlert";

const rupiah = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);

const statusLabels = {
  PENDING: "Menunggu pembayaran",
  PAID: "Lunas · kuota masuk",
  REJECTED: "Perlu diperiksa",
};

export default function BillingPage() {
  const billing = useBillingOverview();
  const createPurchase = useCreateQuotaPurchase();
  const submitTransfer = useSubmitTransferDetails();
  const [activePurchaseId, setActivePurchaseId] = useState("");
  const [payerName, setPayerName] = useState("");
  const [transferReference, setTransferReference] = useState("");
  const [message, setMessage] = useState("");
  const [legalAccepted, setLegalAccepted] = useState(false);

  const data = billing.data;
  const activePurchase = data?.purchases.find(
    (purchase) => purchase.id === activePurchaseId,
  );
  const qris = usePurchaseQris(
    activePurchaseId,
    Boolean(activePurchase?.qrisAvailable),
  );
  const paymentReady = Boolean(
    data?.paymentSettings?.qrisAvailable ||
    (data?.paymentSettings?.bankName &&
      data.paymentSettings.accountName &&
      data.paymentSettings.accountNumber),
  );
  const pendingCount =
    data?.purchases.filter((purchase) => purchase.status === "PENDING")
      .length ?? 0;

  async function startPurchase(packageId: string) {
    setMessage("");
    if (!legalAccepted) {
      setMessage(
        "Setujui Ketentuan dan Pemberitahuan Privasi sebelum membuat pesanan.",
      );
      return;
    }
    try {
      const purchase = await createPurchase.mutateAsync({
        packageId,
        termsVersion: TERMS_VERSION,
        privacyNoticeVersion: PRIVACY_NOTICE_VERSION,
      });
      setActivePurchaseId(purchase.id);
      setPayerName("");
      setTransferReference("");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      setMessage(getUserErrorMessage(error, "Pesanan gagal dibuat. Coba lagi."));
    }
  }

  async function reportTransfer(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activePurchase) return;
    setMessage("");
    try {
      await submitTransfer.mutateAsync({
        purchaseId: activePurchase.id,
        payerName,
        transferReference,
      });
      setMessage(
        "Info pembayaran terkirim. Admin akan mencocokkan transaksi sebelum kuota ditambahkan.",
      );
      setActivePurchaseId("");
    } catch (error) {
      setMessage(
        getUserErrorMessage(error, "Info pembayaran gagal dikirim. Coba lagi."),
      );
    }
  }

  async function copyText(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setMessage("Nomor rekening disalin.");
    } catch {
      setMessage("Nomor rekening tidak dapat disalin otomatis.");
    }
  }

  return (
    <div
      data-theme="skillcoach"
      className="mx-auto max-w-6xl space-y-8 pb-6 sm:space-y-10"
    >
      <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-primary">
            <Wallet className="size-4" /> Skill Coach · Kuota
          </p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Paket review
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
            Tambah kuota saat dibutuhkan. Kuota gratis bulanan selalu digunakan
            lebih dulu.
          </p>
        </div>
        <Button
          variant="outline"
          size="lg"
          className="h-11 rounded-xl"
          render={<Link to="/projects" />}
        >
          Lihat proyek <ArrowRight data-icon="inline-end" />
        </Button>
      </header>

      {message && (
        <div
          role="status"
          className="alert alert-info rounded-2xl border border-primary/15 bg-primary/5 text-foreground"
        >
          <BadgeCheck className="size-5 text-primary" />
          <span>{message}</span>
        </div>
      )}
      {billing.isError && (
        <ErrorAlert
          message={getUserErrorMessage(billing.error, "Informasi kuota belum dapat dimuat.")}
          onRetry={() => void billing.refetch()}
        />
      )}

      <section className="grid gap-5 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#32285f] via-[#5044a5] to-[#7669d2] p-6 text-white shadow-lg shadow-[#4d409e]/15 sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-20 size-72 rounded-full border-[40px] border-white/[0.08]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-32 right-24 size-64 rounded-full bg-white/[0.04] blur-2xl"
          />
          <div className="relative flex items-start justify-between gap-5">
            <div>
              <p className="text-sm font-medium text-white/70">
                Saldo kuota pembelian
              </p>
              <p className="mt-3 text-5xl font-semibold tracking-tight sm:text-6xl">
                {billing.isLoading ? (
                  <span className="inline-block h-14 w-20 animate-pulse rounded-xl bg-white/15 align-middle" />
                ) : (
                  (data?.purchasedCredits ?? 0)
                )}
                <span className="ml-2 text-base font-medium text-white/75">
                  review
                </span>
              </p>
            </div>
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl border border-white/15 bg-white/10 sm:size-14">
              <Sparkles className="size-6 text-[#efeaff]" />
            </span>
          </div>
          <div className="relative mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-white/75">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="size-4" /> Tidak kedaluwarsa bulanan
            </span>
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="size-4" /> Tersimpan di akunmu
            </span>
          </div>
        </div>

        <div className="stats stats-vertical w-full border border-base-300 bg-base-100 shadow-sm sm:stats-horizontal lg:stats-vertical">
          <div className="stat px-5 py-4 sm:px-6">
            <div className="stat-figure text-primary">
              <Clock3 className="size-5" />
            </div>
            <div className="stat-title text-xs">Pesanan menunggu</div>
            <div className="stat-value text-2xl">
              {billing.isLoading ? "—" : pendingCount}
            </div>
            <div className="stat-desc">Maksimal 3 pesanan aktif</div>
          </div>
          <div className="stat px-5 py-4 sm:px-6">
            <div className="stat-figure text-secondary">
              <CreditCard className="size-5" />
            </div>
            <div className="stat-title text-xs">Metode tersedia</div>
            <div className="stat-value text-2xl">
              {data?.paymentSettings?.qrisAvailable
                ? "QRIS"
                : paymentReady
                  ? "Transfer"
                  : "—"}
            </div>
            <div className="stat-desc">
              Dikonfirmasi admin sebelum kuota masuk
            </div>
          </div>
        </div>
      </section>

      {activePurchase?.status === "PENDING" && (
        <Card className="overflow-hidden border-primary/20 shadow-lg shadow-primary/5">
          <div className="flex flex-col gap-4 border-b border-primary/10 bg-gradient-to-r from-primary/10 via-secondary/60 to-transparent px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="default"
                  className="bg-primary text-primary-foreground"
                >
                  Pesanan aktif
                </Badge>
                <span className="text-xs font-medium text-muted-foreground">
                  {activePurchase.orderNumber}
                </span>
              </div>
              <h2 className="mt-2 text-xl font-semibold tracking-tight sm:text-2xl">
                Selesaikan pembayaran
              </h2>
            </div>
            <div className="rounded-2xl border border-primary/10 bg-background/85 px-4 py-3">
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Total pembayaran
              </p>
              <p className="mt-1 text-xl font-bold text-primary">
                {rupiah(activePurchase.amountIdr)}
              </p>
            </div>
          </div>

          <CardContent className="grid gap-6 pt-5 lg:grid-cols-[0.9fr_1.1fr] lg:pt-6">
            <div className="rounded-2xl border border-base-300 bg-base-200/40 p-4 sm:p-6">
              {activePurchase.qrisAvailable ? (
                <>
                  <div className="flex items-center gap-2 font-semibold">
                    <QrCode className="size-5 text-primary" /> Scan QRIS GoPay
                  </div>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    Gunakan aplikasi pembayaran di perangkat lain. Masukkan
                    nominal pesanan dengan tepat.
                  </p>
                  <div className="mx-auto mt-5 grid min-h-64 max-w-[320px] place-items-center rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm">
                    {qris.isLoading ? (
                      <LoaderCircle
                        className="size-8 animate-spin text-primary"
                        aria-label="Memuat QRIS"
                      />
                    ) : qris.data?.url ? (
                      <img
                        src={qris.data.url}
                        alt="QRIS pembayaran Skill Coach"
                        className="aspect-square w-full rounded-lg object-contain"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="px-4 text-center text-sm text-muted-foreground">
                        <QrCode className="mx-auto mb-3 size-8 opacity-60" />
                        QRIS belum bisa dimuat.
                        <Button
                          variant="outline"
                          size="sm"
                          className="mt-3"
                          onClick={() => void qris.refetch()}
                        >
                          <RefreshCw /> Coba lagi
                        </Button>
                      </div>
                    )}
                  </div>
                  <div className="mt-4 flex items-start gap-2 text-xs leading-5 text-muted-foreground">
                    <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" />{" "}
                    Pastikan nama penerima di aplikasi pembayaran sesuai sebelum
                    membayar.
                  </div>
                </>
              ) : activePurchase.bankNameSnapshot ? (
                <>
                  <div className="flex items-center gap-2 font-semibold">
                    <Banknote className="size-5 text-primary" /> Transfer bank
                  </div>
                  <p className="mt-4 text-sm text-muted-foreground">
                    {activePurchase.bankNameSnapshot} · atas nama{" "}
                    {activePurchase.accountNameSnapshot}
                  </p>
                  <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-base-300 bg-base-100 p-4">
                    <span className="break-all text-lg font-bold tracking-wide">
                      {activePurchase.accountNumberSnapshot}
                    </span>
                    <Button
                      variant="outline"
                      size="icon"
                      aria-label="Salin nomor rekening"
                      onClick={() =>
                        void copyText(
                          activePurchase.accountNumberSnapshot || "",
                        )
                      }
                    >
                      <Copy />
                    </Button>
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Instruksi pembayaran tidak tersedia. Hubungi dukungan.
                </p>
              )}
              {activePurchase.instructionsSnapshot && (
                <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                  {activePurchase.instructionsSnapshot}
                </p>
              )}
              <p className="mt-4 flex items-start gap-2 border-t border-base-300 pt-4 text-xs leading-5 text-muted-foreground">
                <LockKeyhole className="mt-0.5 size-4 shrink-0 text-primary" />{" "}
                Gambar QRIS tampil melalui tautan pribadi yang kedaluwarsa
                otomatis.
              </p>
            </div>

            <div className="space-y-5">
              <ul className="steps steps-horizontal w-full text-[11px] sm:text-xs">
                <li className="step step-primary">Pilih paket</li>
                <li className="step step-primary">Bayar</li>
                <li className="step">Verifikasi admin</li>
              </ul>
              <form
                onSubmit={reportTransfer}
                className="space-y-4 rounded-2xl border border-base-300 p-5 sm:p-6"
              >
                <div>
                  <h3 className="font-semibold">Sudah membayar?</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Masukkan detail agar admin mudah menemukan transaksi.
                  </p>
                </div>
                <label className="block text-sm font-medium">
                  Nama pengirim
                  <Input
                    required
                    minLength={2}
                    maxLength={100}
                    value={payerName}
                    onChange={(event) => setPayerName(event.target.value)}
                    className="mt-2"
                    placeholder="Nama pada akun pembayaran"
                  />
                </label>
                <label className="block text-sm font-medium">
                  Referensi / catatan transaksi
                  <Input
                    required
                    minLength={3}
                    maxLength={150}
                    value={transferReference}
                    onChange={(event) =>
                      setTransferReference(event.target.value)
                    }
                    className="mt-2"
                    placeholder="Nomor referensi atau waktu pembayaran"
                  />
                </label>
                <div className="alert alert-warning rounded-xl py-3 text-xs leading-5">
                  <ShieldCheck className="size-4 shrink-0" /> Kuota baru masuk
                  setelah admin mencocokkan transaksi. Jangan kirim PIN atau
                  OTP.
                </div>
                <Button
                  type="submit"
                  size="lg"
                  disabled={submitTransfer.isPending}
                  className="h-12 w-full rounded-xl"
                >
                  {submitTransfer.isPending ? (
                    <LoaderCircle className="animate-spin" />
                  ) : (
                    <CheckCircle2 />
                  )}
                  {submitTransfer.isPending
                    ? "Mengirim info…"
                    : "Kirim info pembayaran"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="h-11 w-full rounded-xl"
                  onClick={() => setActivePurchaseId("")}
                >
                  Nanti saja
                </Button>
              </form>
            </div>
          </CardContent>
        </Card>
      )}

      <section className="space-y-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-primary">
              Pilih sesuai kebutuhan
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight">
              Paket kuota
            </h2>
          </div>
          <Badge variant="secondary" className="w-fit gap-1.5 px-3 py-1.5">
            <Check className="size-3.5" /> Sekali beli · tanpa langganan
          </Badge>
        </div>

        {!!data?.packages.length && (
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-base-300 bg-base-100 p-4 text-sm leading-6 shadow-sm">
            <input
              type="checkbox"
              checked={legalAccepted}
              onChange={(event) => setLegalAccepted(event.target.checked)}
              className="checkbox checkbox-primary mt-0.5 size-5 shrink-0"
            />
            <span>
              Saya menyetujui{" "}
              <Link
                to="/terms"
                className="font-semibold text-primary underline underline-offset-2"
              >
                Ketentuan Layanan
              </Link>{" "}
              dan telah membaca{" "}
              <Link
                to="/privacy"
                className="font-semibold text-primary underline underline-offset-2"
              >
                Pemberitahuan Privasi
              </Link>{" "}
              terbaru.
            </span>
          </label>
        )}

        {billing.isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <Card key={item} className="space-y-4 p-6">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-10 w-36" />
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-11 w-full rounded-xl" />
              </Card>
            ))}
          </div>
        ) : !data?.packages.length ? (
          <Card className="p-8 text-center sm:p-10">
            <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-secondary text-primary">
              <Wallet className="size-6" />
            </div>
            <h3 className="mt-4 font-semibold">Paket belum tersedia</h3>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
              Admin sedang menyiapkan paket dan metode pembayaran.
            </p>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data.packages.map((quotaPackage, index) => (
              <article
                key={quotaPackage.id}
                className={`card relative overflow-hidden border bg-base-100 transition duration-200 hover:-translate-y-1 hover:shadow-lg ${index === 1 ? "border-primary/50 shadow-md shadow-primary/10" : "border-base-300 shadow-sm"}`}
              >
                {index === 1 && (
                  <span className="badge badge-primary absolute right-4 top-4 border-0">
                    Pilihan populer
                  </span>
                )}
                <div className="card-body gap-0 p-5 sm:p-6">
                  <p className="text-sm font-semibold text-muted-foreground">
                    {quotaPackage.name}
                  </p>
                  <p className="mt-5 text-4xl font-semibold tracking-tight text-foreground">
                    {quotaPackage.reviewCredits}
                    <span className="ml-2 text-base font-medium text-muted-foreground">
                      review
                    </span>
                  </p>
                  <p className="mt-3 min-h-12 text-sm leading-6 text-muted-foreground">
                    {quotaPackage.description ||
                      "Kuota tambahan untuk karya berikutnya."}
                  </p>
                  <div className="my-5 border-t border-dashed border-base-300" />
                  <p className="text-2xl font-bold tracking-tight">
                    {rupiah(quotaPackage.priceIdr)}
                  </p>
                  <Button
                    size="lg"
                    className="mt-5 h-12 w-full rounded-xl"
                    disabled={!paymentReady || createPurchase.isPending}
                    onClick={() => void startPurchase(quotaPackage.id)}
                  >
                    {createPurchase.isPending ? (
                      <LoaderCircle className="animate-spin" />
                    ) : (
                      <ArrowDownToLine />
                    )}
                    {createPurchase.isPending
                      ? "Menyiapkan pesanan…"
                      : "Pilih paket"}
                  </Button>
                  {!paymentReady && (
                    <p className="mt-2 text-center text-xs text-muted-foreground">
                      Metode pembayaran belum disiapkan.
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <Card className="overflow-hidden">
        <CardHeader className="border-b border-base-300 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <CardTitle>Riwayat pesanan</CardTitle>
            <CardDescription>
              Pantau status dan lanjutkan pembayaran yang belum selesai.
            </CardDescription>
          </div>
          <Badge variant="outline" className="mt-2 sm:mt-0">
            {data?.purchases.length ?? 0} pesanan
          </Badge>
        </CardHeader>
        {!data?.purchases.length ? (
          <CardContent className="pt-5 text-sm text-muted-foreground">
            Pesanan yang kamu buat akan muncul di sini.
          </CardContent>
        ) : (
          <div className="divide-y divide-base-300">
            {data.purchases.map((purchase) => (
              <article
                key={purchase.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">
                      {purchase.packageName} · {purchase.reviewCredits} review
                    </p>
                    <Badge
                      variant={
                        purchase.status === "PAID"
                          ? "success"
                          : purchase.status === "REJECTED"
                            ? "warning"
                            : "secondary"
                      }
                    >
                      {purchase.status === "PAID" && (
                        <Check className="size-3" />
                      )}
                      {statusLabels[purchase.status]}
                    </Badge>
                  </div>
                  <p className="mt-1 break-all text-xs text-muted-foreground">
                    {purchase.orderNumber} ·{" "}
                    {new Date(purchase.createdAt).toLocaleString("id-ID")}
                  </p>
                  {purchase.adminNote && (
                    <p className="mt-2 text-sm text-warning">
                      Catatan admin: {purchase.adminNote}
                    </p>
                  )}
                </div>
                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <span className="font-semibold">
                    {rupiah(purchase.amountIdr)}
                  </span>
                  {purchase.status === "PENDING" && !purchase.submittedAt && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="rounded-xl"
                      onClick={() => setActivePurchaseId(purchase.id)}
                    >
                      Lanjut bayar <ArrowRight data-icon="inline-end" />
                    </Button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
