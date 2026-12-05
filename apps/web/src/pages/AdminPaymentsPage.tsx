import { useEffect, useState } from "react";
import {
  BadgeCheck,
  Banknote,
  CheckCircle2,
  CircleAlert,
  ImagePlus,
  PackagePlus,
  QrCode,
  ShieldCheck,
  Upload,
  Users,
  XCircle,
} from "lucide-react";
import {
  useAdminPaymentDashboard,
  useConfirmManualPurchase,
  useCreateQuotaPackage,
  useCreateQrisUploadUrl,
  useProfile,
  useRejectManualPurchase,
  useSaveManualPaymentSettings,
  useUpdateQuotaPackage,
} from "../api";
import { getUserErrorMessage } from "../lib/errors";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Skeleton } from "../components/ui/skeleton";
import { Textarea } from "../components/ui/textarea";
import { ErrorAlert } from "../components/ui/ErrorAlert";

const rupiah = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);

type ReviewAction =
  | { type: "confirm"; purchaseId: string }
  | { type: "reject"; purchaseId: string };

export default function AdminPaymentsPage() {
  const profile = useProfile();
  const dashboard = useAdminPaymentDashboard();
  const saveSettings = useSaveManualPaymentSettings();
  const uploadQris = useCreateQrisUploadUrl();
  const createPackage = useCreateQuotaPackage();
  const updatePackage = useUpdateQuotaPackage();
  const confirmPurchase = useConfirmManualPurchase();
  const rejectPurchase = useRejectManualPurchase();
  const [bankName, setBankName] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [instructions, setInstructions] = useState("");
  const [qrisFileKey, setQrisFileKey] = useState<string | null | undefined>();
  const [qrisPreviewUrl, setQrisPreviewUrl] = useState("");
  const [packageCode, setPackageCode] = useState("");
  const [packageName, setPackageName] = useState("");
  const [packageDescription, setPackageDescription] = useState("");
  const [packageCredits, setPackageCredits] = useState("5");
  const [packagePrice, setPackagePrice] = useState("");
  const [message, setMessage] = useState("");
  const [messageIsError, setMessageIsError] = useState(false);
  const [reviewAction, setReviewAction] = useState<ReviewAction | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  function showMessage(text: string) {
    setMessage(text);
    setMessageIsError(false);
  }

  function showError(error: unknown, fallback: string) {
    setMessage(getUserErrorMessage(error, fallback));
    setMessageIsError(true);
  }

  useEffect(() => {
    const settings = dashboard.data?.settings;
    if (!settings) return;
    setBankName(settings.bankName ?? "");
    setAccountName(settings.accountName ?? "");
    setAccountNumber(settings.accountNumber ?? "");
    setInstructions(settings.instructions ?? "");
    setQrisFileKey(undefined);
  }, [dashboard.data?.settings]);

  useEffect(
    () => () => {
      if (qrisPreviewUrl) URL.revokeObjectURL(qrisPreviewUrl);
    },
    [qrisPreviewUrl],
  );

  async function submitSettings(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    try {
      await saveSettings.mutateAsync({
        bankName,
        accountName,
        accountNumber,
        instructions,
        ...(qrisFileKey === undefined ? {} : { qrisFileKey }),
      });
      setQrisFileKey(undefined);
      showMessage("Metode pembayaran tersimpan untuk pesanan baru.");
    } catch (error) {
      showError(error, "Pengaturan gagal disimpan. Coba lagi.");
    }
  }

  async function uploadQrisFile(file?: File) {
    if (!file) return;
    setMessage("");
    try {
      const result = await uploadQris.mutateAsync(file);
      setQrisPreviewUrl(URL.createObjectURL(file));
      setQrisFileKey(result.fileKey);
      showMessage(
        "QRIS diunggah ke penyimpanan privat. Simpan pengaturan untuk mengaktifkannya.",
      );
    } catch (error) {
      showError(error, "Unggah QRIS gagal. Coba lagi.");
    }
  }

  async function submitPackage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    try {
      await createPackage.mutateAsync({
        code: packageCode.trim().toLowerCase(),
        name: packageName.trim(),
        description: packageDescription.trim(),
        reviewCredits: Number(packageCredits),
        priceIdr: Number(packagePrice),
      });
      setPackageCode("");
      setPackageName("");
      setPackageDescription("");
      setPackageCredits("5");
      setPackagePrice("");
      showMessage("Paket kuota berhasil dibuat.");
    } catch (error) {
      showError(error, "Paket gagal dibuat. Periksa kembali isianmu.");
    }
  }

  async function finishReviewAction() {
    if (!reviewAction) return;
    try {
      if (reviewAction.type === "confirm") {
        await confirmPurchase.mutateAsync(reviewAction.purchaseId);
        showMessage("Pesanan dikonfirmasi dan kuota sudah ditambahkan.");
      } else {
        if (rejectReason.trim().length < 3) return;
        await rejectPurchase.mutateAsync({
          purchaseId: reviewAction.purchaseId,
          reason: rejectReason.trim(),
        });
        showMessage("Pesanan ditolak dan catatannya disimpan.");
      }
      setReviewAction(null);
      setRejectReason("");
    } catch (error) {
      showError(error, "Tindakan gagal disimpan. Muat ulang lalu coba lagi.");
    }
  }

  if (dashboard.isLoading || profile.isLoading) {
    return (
      <div
        className="mx-auto max-w-6xl space-y-5"
        aria-label="Memuat dashboard"
      >
        <Skeleton className="h-28 rounded-3xl" />
        <div className="grid gap-5 lg:grid-cols-2">
          <Skeleton className="h-96 rounded-3xl" />
          <Skeleton className="h-96 rounded-3xl" />
        </div>
      </div>
    );
  }

  if (profile.isError) {
    return (
      <div className="mx-auto max-w-2xl">
        <ErrorAlert
          title="Profil admin belum dapat dimuat"
          message={getUserErrorMessage(profile.error, "Periksa koneksi lalu coba lagi.")}
          onRetry={() => void profile.refetch()}
        />
      </div>
    );
  }

  if (!profile.data?.isAdmin) {
    return (
      <Card className="mx-auto max-w-2xl border-error/20">
        <CardHeader>
          <Badge variant="destructive" className="mb-2">
            <ShieldCheck className="size-3.5" /> Akses terbatas
          </Badge>
          <CardTitle>Akses admin diperlukan</CardTitle>
          <CardDescription>
            Akun ini tidak terdaftar sebagai admin pembayaran. Atur email admin
            di environment API lalu masuk kembali.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (dashboard.isError) {
    return (
      <div className="mx-auto max-w-2xl">
        <ErrorAlert
          title="Data pembayaran belum dapat dimuat"
          message={getUserErrorMessage(dashboard.error, "Periksa koneksi lalu coba lagi.")}
          onRetry={() => void dashboard.refetch()}
        />
      </div>
    );
  }

  const data = dashboard.data;
  if (!data) return null;
  const pending = data.purchases.filter(
    (purchase) => purchase.status === "PENDING",
  );
  const closed = data.purchases.filter(
    (purchase) => purchase.status !== "PENDING",
  );
  const isActionPending = confirmPurchase.isPending || rejectPurchase.isPending;

  return (
    <div
      data-theme="skillcoach"
      className="mx-auto max-w-6xl space-y-7 pb-8 sm:space-y-9"
    >
      <header className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#28214d] via-[#5144a6] to-[#776bd0] p-6 text-white shadow-lg shadow-primary/10 sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-24 size-72 rounded-full border-[42px] border-white/[0.08]"
        />
        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-white/70">
              <ShieldCheck className="size-4" /> Ruang admin
            </p>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Pusat pembayaran
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-white/75">
              Atur metode pembayaran dan paket kuota. Periksa transaksi sebelum
              menyetujui pesanan.
            </p>
          </div>
          <div className="stats w-full border border-white/15 bg-white/10 text-white shadow-none sm:w-auto">
            <div className="stat px-5 py-3">
              <div className="stat-title text-white/70">Perlu diperiksa</div>
              <div className="stat-value text-3xl">{data.pendingCount}</div>
              <div className="stat-desc text-white/65">
                Pesanan menunggu verifikasi
              </div>
            </div>
          </div>
        </div>
      </header>

      {message && !messageIsError && (
        <div
          role="status"
          className="alert alert-info rounded-2xl border border-primary/15 bg-primary/5 text-foreground"
        >
          <BadgeCheck className="size-5 text-primary" />
          <span>{message}</span>
        </div>
      )}
      {message && messageIsError && (
        <ErrorAlert message={message} compact />
      )}

      <section className="grid gap-5 xl:grid-cols-2">
        <Card className="overflow-hidden">
          <CardHeader className="border-b border-base-300 bg-base-200/45">
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-2xl bg-secondary text-primary">
                <QrCode className="size-5" />
              </span>
              <div>
                <CardTitle>Metode pembayaran</CardTitle>
                <CardDescription>
                  QRIS privat dan rekening untuk pesanan baru.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-5">
            <form onSubmit={submitSettings} className="space-y-4">
              <div className="rounded-2xl border border-dashed border-primary/25 bg-secondary/40 p-4 sm:p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-background text-primary shadow-sm">
                      <ImagePlus className="size-5" />
                    </span>
                    <div>
                      <p className="font-semibold">QRIS GoPay statis</p>
                      <p className="mt-1 text-xs leading-5 text-muted-foreground">
                        PNG, JPG, WEBP · maksimal 2 MB. Transaksi dicocokkan
                        manual.
                      </p>
                    </div>
                  </div>
                  <label className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90">
                    <Upload className="size-4" />
                    {uploadQris.isPending ? "Mengunggah…" : "Pilih QRIS"}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      disabled={uploadQris.isPending}
                      onChange={(event) => {
                        void uploadQrisFile(event.target.files?.[0]);
                        event.currentTarget.value = "";
                      }}
                    />
                  </label>
                </div>
                {qrisPreviewUrl && (
                  <img
                    src={qrisPreviewUrl}
                    alt="Pratinjau QRIS baru"
                    className="mt-4 max-h-56 w-full rounded-xl border border-base-300 bg-background p-3 object-contain"
                  />
                )}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {qrisFileKey ? (
                    <Badge variant="warning">
                      <CheckCircle2 className="size-3.5" /> QRIS baru · belum
                      aktif
                    </Badge>
                  ) : data.settings?.qrisAvailable && qrisFileKey !== null ? (
                    <Badge variant="success">
                      <CheckCircle2 className="size-3.5" /> QRIS aktif
                    </Badge>
                  ) : (
                    <Badge variant="secondary">QRIS belum diatur</Badge>
                  )}
                  {((qrisFileKey !== undefined && qrisFileKey !== null) ||
                    data.settings?.qrisAvailable) && (
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() => {
                        setQrisFileKey(null);
                        setQrisPreviewUrl("");
                      }}
                    >
                      Hapus QRIS
                    </Button>
                  )}
                </div>
                <p className="mt-3 flex items-start gap-2 text-xs leading-5 text-muted-foreground">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" />{" "}
                  File berada di bucket privat. Link sementara hanya tersedia
                  untuk pemilik pesanan tertunda.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm font-medium">
                  Bank / penyedia rekening
                  <Input
                    maxLength={100}
                    value={bankName}
                    onChange={(event) => setBankName(event.target.value)}
                    placeholder="Contoh: BCA"
                  />
                </label>
                <label className="space-y-1.5 text-sm font-medium">
                  Nama pemilik rekening
                  <Input
                    maxLength={100}
                    value={accountName}
                    onChange={(event) => setAccountName(event.target.value)}
                  />
                </label>
              </div>
              <label className="block space-y-1.5 text-sm font-medium">
                Nomor rekening
                <Input
                  maxLength={50}
                  value={accountNumber}
                  onChange={(event) => setAccountNumber(event.target.value)}
                />
              </label>
              <label className="block space-y-1.5 text-sm font-medium">
                Instruksi tambahan
                <Textarea
                  maxLength={1000}
                  value={instructions}
                  onChange={(event) => setInstructions(event.target.value)}
                  placeholder="Contoh: masukkan nominal sesuai pesanan."
                />
              </label>
              <Button
                type="submit"
                size="lg"
                className="h-11 w-full rounded-xl sm:w-auto"
                disabled={saveSettings.isPending || uploadQris.isPending}
              >
                {saveSettings.isPending
                  ? "Menyimpan…"
                  : "Simpan metode pembayaran"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader className="border-b border-base-300 bg-base-200/45">
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-2xl bg-secondary text-primary">
                <PackagePlus className="size-5" />
              </span>
              <div>
                <CardTitle>Tambah paket kuota</CardTitle>
                <CardDescription>
                  Paket tersedia bagi pengguna setelah disimpan.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-5">
            <form onSubmit={submitPackage} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm font-medium">
                  Kode paket
                  <Input
                    required
                    pattern="[a-z0-9-]+"
                    maxLength={40}
                    value={packageCode}
                    onChange={(event) =>
                      setPackageCode(event.target.value.toLowerCase())
                    }
                    placeholder="review-5"
                  />
                </label>
                <label className="space-y-1.5 text-sm font-medium">
                  Nama paket
                  <Input
                    required
                    maxLength={100}
                    value={packageName}
                    onChange={(event) => setPackageName(event.target.value)}
                    placeholder="Paket Pemula"
                  />
                </label>
                <label className="space-y-1.5 text-sm font-medium">
                  Jumlah review
                  <Input
                    required
                    type="number"
                    min={1}
                    max={10000}
                    value={packageCredits}
                    onChange={(event) => setPackageCredits(event.target.value)}
                  />
                </label>
                <label className="space-y-1.5 text-sm font-medium">
                  Harga (Rupiah)
                  <Input
                    required
                    type="number"
                    min={1}
                    max={100000000}
                    value={packagePrice}
                    onChange={(event) => setPackagePrice(event.target.value)}
                    placeholder="15000"
                  />
                </label>
              </div>
              <label className="block space-y-1.5 text-sm font-medium">
                Deskripsi opsional
                <Input
                  maxLength={300}
                  value={packageDescription}
                  onChange={(event) =>
                    setPackageDescription(event.target.value)
                  }
                  placeholder="Kuota tambahan yang tidak reset bulanan."
                />
              </label>
              <Button
                type="submit"
                size="lg"
                className="h-11 w-full rounded-xl sm:w-auto"
                disabled={createPackage.isPending}
              >
                {createPackage.isPending ? "Menyimpan…" : "Buat paket"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </section>

      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-primary">
              Katalog
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight">
              Paket yang tersedia
            </h2>
          </div>
          <Badge variant="outline">{data.packages.length} paket</Badge>
        </div>
        {data.packages.length ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data.packages.map((quotaPackage) => (
              <Card
                key={quotaPackage.id}
                className="overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <form
                  className="h-full"
                  onSubmit={async (event) => {
                    event.preventDefault();
                    const form = new FormData(event.currentTarget);
                    try {
                      await updatePackage.mutateAsync({
                        id: quotaPackage.id,
                        name: String(form.get("name")),
                        description: String(form.get("description") || ""),
                        reviewCredits: Number(form.get("credits")),
                        priceIdr: Number(form.get("price")),
                      });
                      showMessage("Paket berhasil diperbarui.");
                    } catch (error) {
                      showError(error, "Paket gagal diperbarui. Periksa kembali isianmu.");
                    }
                  }}
                >
                  <CardHeader className="flex-row items-center justify-between gap-3 pb-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-primary">
                        {quotaPackage.code}
                      </p>
                      <p className="mt-1 text-lg font-semibold">
                        {rupiah(quotaPackage.priceIdr)}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant={quotaPackage.active ? "secondary" : "outline"}
                      size="sm"
                      onClick={async () => {
                        try {
                          await updatePackage.mutateAsync({
                            id: quotaPackage.id,
                            active: !quotaPackage.active,
                          });
                          showMessage("Status paket berhasil diperbarui.");
                        } catch (error) {
                          showError(error, "Status paket gagal diperbarui. Coba lagi.");
                        }
                      }}
                    >
                      {quotaPackage.active ? "Aktif" : "Nonaktif"}
                    </Button>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <label className="block space-y-1 text-xs font-medium">
                      Nama
                      <Input
                        name="name"
                        required
                        maxLength={100}
                        defaultValue={quotaPackage.name}
                      />
                    </label>
                    <label className="block space-y-1 text-xs font-medium">
                      Deskripsi
                      <Input
                        name="description"
                        maxLength={300}
                        defaultValue={quotaPackage.description ?? ""}
                      />
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="block space-y-1 text-xs font-medium">
                        Review
                        <Input
                          name="credits"
                          type="number"
                          min={1}
                          defaultValue={quotaPackage.reviewCredits}
                        />
                      </label>
                      <label className="block space-y-1 text-xs font-medium">
                        Harga
                        <Input
                          name="price"
                          type="number"
                          min={1}
                          defaultValue={quotaPackage.priceIdr}
                        />
                      </label>
                    </div>
                    <Button
                      type="submit"
                      variant="outline"
                      className="mt-1 w-full rounded-xl"
                      disabled={updatePackage.isPending}
                    >
                      Simpan perubahan
                    </Button>
                  </CardContent>
                </form>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              Belum ada paket. Buat paket dari formulir di atas.
            </CardContent>
          </Card>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-primary">
              Tindakan admin
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight">
              Menunggu verifikasi
            </h2>
          </div>
          <Badge variant={pending.length ? "warning" : "success"}>
            {pending.length} pesanan
          </Badge>
        </div>
        {!pending.length ? (
          <Card>
            <CardContent className="flex items-center gap-3 py-6 text-sm text-muted-foreground">
              <CheckCircle2 className="size-5 text-success" />
              Tidak ada pesanan menunggu pembayaran.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {pending.map((purchase) => (
              <Card key={purchase.id} className="overflow-hidden">
                <div className="grid gap-0 lg:grid-cols-[1fr_auto]">
                  <div className="p-5 sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold">
                            {purchase.packageName} · {purchase.reviewCredits}{" "}
                            review
                          </h3>
                          <Badge variant="warning">Menunggu</Badge>
                        </div>
                        <p className="mt-1 break-all text-sm text-muted-foreground">
                          {purchase.user.displayName} · {purchase.user.email}
                        </p>
                        <p className="mt-1 break-all text-xs text-muted-foreground">
                          {purchase.orderNumber} ·{" "}
                          {new Date(purchase.createdAt).toLocaleString("id-ID")}
                        </p>
                      </div>
                      <p className="text-xl font-bold tracking-tight">
                        {rupiah(purchase.amountIdr)}
                      </p>
                    </div>
                    {purchase.submittedAt ? (
                      <div className="mt-5 rounded-2xl border border-base-300 bg-base-200/45 p-4">
                        <div className="grid gap-3 sm:grid-cols-2">
                          <p className="text-sm">
                            Nama pengirim
                            <strong className="mt-1 block">
                              {purchase.payerName}
                            </strong>
                          </p>
                          <p className="text-sm">
                            Referensi transaksi
                            <strong className="mt-1 block break-all">
                              {purchase.transferReference}
                            </strong>
                          </p>
                        </div>
                        <p className="mt-3 flex items-start gap-2 text-xs leading-5 text-warning">
                          <CircleAlert className="mt-0.5 size-4 shrink-0" />
                          Cocokkan nama, nominal, dan referensi dengan transaksi
                          GoPay Merchant sebelum konfirmasi.
                        </p>
                        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                          <Button
                            type="button"
                            variant="default"
                            className="h-10 rounded-xl bg-success text-success-content hover:bg-success/90"
                            onClick={() =>
                              setReviewAction({
                                type: "confirm",
                                purchaseId: purchase.id,
                              })
                            }
                          >
                            <CheckCircle2 /> Konfirmasi lunas
                          </Button>
                          <Button
                            type="button"
                            variant="destructive"
                            className="h-10 rounded-xl"
                            onClick={() =>
                              setReviewAction({
                                type: "reject",
                                purchaseId: purchase.id,
                              })
                            }
                          >
                            <XCircle /> Tolak pesanan
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <p className="mt-5 rounded-xl bg-base-200/60 p-4 text-sm text-muted-foreground">
                        Pengguna belum mengirim detail transfer.
                      </p>
                    )}
                  </div>
                  <aside className="flex items-center gap-3 border-t border-base-300 bg-base-200/35 px-5 py-4 text-xs text-muted-foreground lg:w-52 lg:flex-col lg:items-start lg:justify-center lg:border-l lg:border-t-0">
                    <Users className="size-4 text-primary" />
                    Dibuat{" "}
                    {new Date(purchase.createdAt).toLocaleDateString("id-ID")}
                  </aside>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <Card className="overflow-hidden">
        <CardHeader className="border-b border-base-300 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <CardTitle>Riwayat pesanan</CardTitle>
            <CardDescription>
              Daftar pesanan yang sudah ditutup.
            </CardDescription>
          </div>
          <Badge variant="outline" className="mt-2 sm:mt-0">
            {closed.length} pesanan
          </Badge>
        </CardHeader>
        {!closed.length ? (
          <CardContent className="pt-5 text-sm text-muted-foreground">
            Belum ada pesanan selesai.
          </CardContent>
        ) : (
          <div className="divide-y divide-base-300">
            {closed.map((purchase) => (
              <article
                key={purchase.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
              >
                <div className="min-w-0">
                  <p className="break-all font-medium">
                    {purchase.user.email} · {purchase.packageName}
                  </p>
                  <p className="mt-1 break-all text-xs text-muted-foreground">
                    {purchase.orderNumber} ·{" "}
                    {purchase.adminNote || purchase.transferReference || ""}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                  <span className="font-semibold">
                    {rupiah(purchase.amountIdr)}
                  </span>
                  <Badge
                    variant={
                      purchase.status === "PAID" ? "success" : "destructive"
                    }
                  >
                    {purchase.status === "PAID" ? (
                      <>
                        <CheckCircle2 className="size-3.5" /> Lunas
                      </>
                    ) : (
                      <>
                        <XCircle className="size-3.5" /> Ditolak
                      </>
                    )}
                  </Badge>
                </div>
              </article>
            ))}
          </div>
        )}
      </Card>

      {reviewAction && (
        <div className="modal modal-open z-50" role="presentation">
          <div className="modal-box max-h-[90dvh] rounded-3xl p-5 sm:p-7">
            <div className="flex items-start gap-3">
              <span
                className={`grid size-11 shrink-0 place-items-center rounded-2xl ${reviewAction.type === "confirm" ? "bg-success/10 text-success" : "bg-error/10 text-error"}`}
              >
                {reviewAction.type === "confirm" ? (
                  <CheckCircle2 />
                ) : (
                  <CircleAlert />
                )}
              </span>
              <div>
                <h3 className="text-lg font-semibold">
                  {reviewAction.type === "confirm"
                    ? "Konfirmasi pembayaran?"
                    : "Tolak pesanan?"}
                </h3>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  {reviewAction.type === "confirm"
                    ? "Pastikan dana benar-benar terlihat di GoPay Merchant atau mutasi rekening. Kuota akan langsung ditambahkan satu kali."
                    : "Berikan catatan yang jelas agar pengguna tahu hal yang perlu diperiksa."}
                </p>
              </div>
            </div>
            {reviewAction.type === "reject" && (
              <label className="mt-5 block space-y-2 text-sm font-medium">
                Catatan penolakan
                <Textarea
                  autoFocus
                  minLength={3}
                  maxLength={500}
                  required
                  value={rejectReason}
                  onChange={(event) => setRejectReason(event.target.value)}
                  placeholder="Contoh: nominal transaksi belum cocok dengan pesanan."
                />
              </label>
            )}
            <div className="modal-action flex-col-reverse sm:flex-row">
              <Button
                type="button"
                variant="outline"
                className="h-11 w-full rounded-xl sm:w-auto"
                disabled={isActionPending}
                onClick={() => setReviewAction(null)}
              >
                Batal
              </Button>
              <Button
                type="button"
                variant={
                  reviewAction.type === "confirm" ? "default" : "destructive"
                }
                className="h-11 w-full rounded-xl sm:w-auto"
                disabled={
                  isActionPending ||
                  (reviewAction.type === "reject" &&
                    rejectReason.trim().length < 3)
                }
                onClick={() => void finishReviewAction()}
              >
                {isActionPending ? (
                  "Memproses…"
                ) : reviewAction.type === "confirm" ? (
                  <>
                    <Banknote /> Konfirmasi lunas
                  </>
                ) : (
                  <>
                    <XCircle /> Tolak pesanan
                  </>
                )}
              </Button>
            </div>
          </div>
          <button
            type="button"
            aria-label="Tutup dialog"
            className="modal-backdrop cursor-default"
            onClick={() => {
              if (!isActionPending) setReviewAction(null);
            }}
          />
        </div>
      )}
    </div>
  );
}
