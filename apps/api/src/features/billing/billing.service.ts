import { randomBytes } from "node:crypto";
import { prisma } from "../../app.js";
import { PRIVACY_NOTICE_VERSION, TERMS_VERSION } from "../auth/auth.constants.js";
import {
  createQrisUploadUrl,
  createQrisViewUrl,
  validateQrisFile,
} from "./payment-qris.service.js";

const billingError = (message: string, status: number, code: string) =>
  Object.assign(Error(message), { status, code });

const userPurchaseSelect = {
  id: true,
  orderNumber: true,
  packageName: true,
  reviewCredits: true,
  amountIdr: true,
  status: true,
  bankNameSnapshot: true,
  accountNameSnapshot: true,
  accountNumberSnapshot: true,
  instructionsSnapshot: true,
  qrisFileKeySnapshot: true,
  payerName: true,
  transferReference: true,
  submittedAt: true,
  adminNote: true,
  confirmedAt: true,
  createdAt: true,
} as const;

function publicPurchase<T extends { qrisFileKeySnapshot: string | null }>(
  purchase: T,
) {
  const { qrisFileKeySnapshot, ...details } = purchase;
  return { ...details, qrisAvailable: Boolean(qrisFileKeySnapshot) };
}

export async function getBillingOverview(userId: string) {
  const [user, packages, settings, purchases] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { purchasedReviewCredits: true },
    }),
    prisma.manualQuotaPackage.findMany({
      where: { active: true },
      orderBy: [{ reviewCredits: "asc" }, { priceIdr: "asc" }],
      select: {
        id: true,
        code: true,
        name: true,
        description: true,
        reviewCredits: true,
        priceIdr: true,
      },
    }),
    prisma.manualPaymentSettings.findUnique({
      where: { id: "default" },
      select: {
        bankName: true,
        accountName: true,
        accountNumber: true,
        instructions: true,
        qrisFileKey: true,
      },
    }),
    prisma.manualQuotaPurchase.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: userPurchaseSelect,
    }),
  ]);

  return {
    purchasedCredits: user?.purchasedReviewCredits ?? 0,
    packages,
    paymentSettings: settings
      ? {
          bankName: settings.bankName,
          accountName: settings.accountName,
          accountNumber: settings.accountNumber,
          instructions: settings.instructions,
          qrisAvailable: Boolean(settings.qrisFileKey),
        }
      : null,
    purchases: purchases.map(publicPurchase),
  };
}

export async function createManualPurchase(
  userId: string,
  packageId: string,
  consent: { termsVersion: string; privacyNoticeVersion: string },
) {
  if (
    consent.termsVersion !== TERMS_VERSION ||
    consent.privacyNoticeVersion !== PRIVACY_NOTICE_VERSION
  ) {
    throw billingError(
      "Persetujuan ketentuan atau privasi belum sesuai versi terbaru.",
      422,
      "LEGAL_CONSENT_REQUIRED",
    );
  }
  const [quotaPackage, settings] = await Promise.all([
    prisma.manualQuotaPackage.findFirst({
      where: { id: packageId, active: true },
    }),
    prisma.manualPaymentSettings.findUnique({ where: { id: "default" } }),
  ]);
  if (!quotaPackage) {
    throw billingError("Paket kuota tidak tersedia.", 404, "PACKAGE_NOT_FOUND");
  }
  if (
    !settings ||
    (!settings.qrisFileKey &&
      !(settings.bankName && settings.accountName && settings.accountNumber))
  ) {
    throw billingError(
      "Informasi pembayaran belum disiapkan. Hubungi dukungan.",
      503,
      "PAYMENT_NOT_CONFIGURED",
    );
  }
  const pendingCount = await prisma.manualQuotaPurchase.count({
    where: { userId, status: "PENDING" },
  });
  if (pendingCount >= 3) {
    throw billingError(
      "Selesaikan atau hubungi dukungan untuk pesanan tertunda sebelum membuat pesanan baru.",
      429,
      "TOO_MANY_PENDING_PURCHASES",
    );
  }

  const orderNumber = `SC-${Date.now().toString(36).toUpperCase()}-${randomBytes(3).toString("hex").toUpperCase()}`;
  const acceptedAt = new Date();
  const purchase = await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: {
        termsVersion: TERMS_VERSION,
        termsAcceptedAt: acceptedAt,
        privacyNoticeVersion: PRIVACY_NOTICE_VERSION,
        privacyNoticeAcceptedAt: acceptedAt,
      },
    });
    return tx.manualQuotaPurchase.create({
      data: {
        orderNumber,
        userId,
        packageCode: quotaPackage.code,
        packageName: quotaPackage.name,
        reviewCredits: quotaPackage.reviewCredits,
        amountIdr: quotaPackage.priceIdr,
        bankNameSnapshot: settings.bankName,
        accountNameSnapshot: settings.accountName,
        accountNumberSnapshot: settings.accountNumber,
        instructionsSnapshot: settings.instructions,
        qrisFileKeySnapshot: settings.qrisFileKey,
      },
      select: userPurchaseSelect,
    });
  });
  return publicPurchase(purchase);
}

export async function getPurchaseQris(userId: string, purchaseId: string) {
  const purchase = await prisma.manualQuotaPurchase.findFirst({
    where: { id: purchaseId, userId, status: "PENDING" },
    select: { qrisFileKeySnapshot: true },
  });
  if (!purchase) {
    throw billingError("Pesanan tidak ditemukan atau sudah diproses.", 404, "PURCHASE_NOT_FOUND");
  }
  if (!purchase.qrisFileKeySnapshot) {
    throw billingError("QRIS tidak tersedia untuk pesanan ini.", 404, "QRIS_NOT_AVAILABLE");
  }
  return createQrisViewUrl(purchase.qrisFileKeySnapshot);
}

export function createAdminQrisUploadUrl(contentType: string, size: number) {
  return createQrisUploadUrl(contentType, size);
}

export async function submitTransferDetails(
  userId: string,
  purchaseId: string,
  input: { payerName: string; transferReference: string },
) {
  const updated = await prisma.manualQuotaPurchase.updateMany({
    where: { id: purchaseId, userId, status: "PENDING" },
    data: {
      payerName: input.payerName.trim(),
      transferReference: input.transferReference.trim(),
      submittedAt: new Date(),
    },
  });
  if (!updated.count) {
    throw billingError(
      "Pesanan tidak ditemukan atau sudah diproses.",
      404,
      "PURCHASE_NOT_FOUND",
    );
  }
  const purchase = await prisma.manualQuotaPurchase.findUniqueOrThrow({
    where: { id: purchaseId },
    select: userPurchaseSelect,
  });
  return publicPurchase(purchase);
}

export async function getAdminPaymentDashboard() {
  const [packages, settings, purchases] = await Promise.all([
    prisma.manualQuotaPackage.findMany({
      orderBy: [{ active: "desc" }, { createdAt: "desc" }],
    }),
    prisma.manualPaymentSettings.findUnique({ where: { id: "default" } }),
    prisma.manualQuotaPurchase.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        user: { select: { email: true, displayName: true, username: true } },
      },
    }),
  ]);
  const statusOrder = { PENDING: 0, PAID: 1, REJECTED: 2 } as const;
  purchases.sort(
    (first, second) =>
      statusOrder[first.status] - statusOrder[second.status] ||
      second.createdAt.getTime() - first.createdAt.getTime(),
  );
  return {
    packages,
    settings: settings
      ? {
          bankName: settings.bankName,
          accountName: settings.accountName,
          accountNumber: settings.accountNumber,
          instructions: settings.instructions,
          qrisAvailable: Boolean(settings.qrisFileKey),
        }
      : null,
    purchases: purchases.map(publicPurchase),
    pendingCount: purchases.filter((purchase) => purchase.status === "PENDING")
      .length,
  };
}

export async function saveManualPaymentSettings(input: {
  bankName?: string;
  accountName?: string;
  accountNumber?: string;
  instructions?: string;
  qrisFileKey?: string | null;
}) {
  const existing = await prisma.manualPaymentSettings.findUnique({
    where: { id: "default" },
    select: { qrisFileKey: true },
  });
  const qrisFileKey = input.qrisFileKey === undefined
    ? existing?.qrisFileKey ?? null
    : input.qrisFileKey;
  if (qrisFileKey) await validateQrisFile(qrisFileKey);

  const bankName = input.bankName?.trim() || null;
  const accountName = input.accountName?.trim() || null;
  const accountNumber = input.accountNumber?.trim() || null;
  const hasBankTransfer = Boolean(bankName && accountName && accountNumber);
  if (!qrisFileKey && !hasBankTransfer) {
    throw billingError(
      "Tambahkan QRIS atau lengkapi semua detail rekening transfer.",
      422,
      "PAYMENT_METHOD_REQUIRED",
    );
  }
  const saved = await prisma.manualPaymentSettings.upsert({
    where: { id: "default" },
    create: {
      id: "default",
      bankName,
      accountName,
      accountNumber,
      instructions: input.instructions?.trim() || null,
      qrisFileKey,
    },
    update: {
      bankName,
      accountName,
      accountNumber,
      instructions: input.instructions?.trim() || null,
      qrisFileKey,
    },
  });
  return {
    bankName: saved.bankName,
    accountName: saved.accountName,
    accountNumber: saved.accountNumber,
    instructions: saved.instructions,
    qrisAvailable: Boolean(saved.qrisFileKey),
  };
}

export async function createQuotaPackage(input: {
  code: string;
  name: string;
  description?: string;
  reviewCredits: number;
  priceIdr: number;
}) {
  return prisma.manualQuotaPackage.create({
    data: {
      ...input,
      code: input.code.trim().toLowerCase(),
      name: input.name.trim(),
      description: input.description?.trim() || null,
    },
  });
}

export async function updateQuotaPackage(
  packageId: string,
  input: {
    name?: string;
    description?: string | null;
    reviewCredits?: number;
    priceIdr?: number;
    active?: boolean;
  },
) {
  const updated = await prisma.manualQuotaPackage.updateMany({
    where: { id: packageId },
    data: {
      ...input,
      ...(input.name === undefined ? {} : { name: input.name.trim() }),
      ...(input.description === undefined
        ? {}
        : { description: input.description?.trim() || null }),
    },
  });
  if (!updated.count) {
    throw billingError("Paket kuota tidak ditemukan.", 404, "PACKAGE_NOT_FOUND");
  }
  return prisma.manualQuotaPackage.findUniqueOrThrow({
    where: { id: packageId },
  });
}

export async function confirmManualPurchase(
  purchaseId: string,
  adminUserId: string,
) {
  return prisma.$transaction(async (tx) => {
    const purchase = await tx.manualQuotaPurchase.findUnique({
      where: { id: purchaseId },
      select: { status: true, userId: true, reviewCredits: true, submittedAt: true },
    });
    if (!purchase) {
      throw billingError("Pesanan tidak ditemukan.", 404, "PURCHASE_NOT_FOUND");
    }
    if (purchase.status === "PAID") return { alreadyConfirmed: true as const };
    if (purchase.status !== "PENDING" || !purchase.submittedAt) {
      throw billingError(
        "Pesanan belum melaporkan transfer atau sudah ditolak.",
        409,
        "PURCHASE_NOT_CONFIRMABLE",
      );
    }

    const now = new Date();
    const changed = await tx.manualQuotaPurchase.updateMany({
      where: { id: purchaseId, status: "PENDING", submittedAt: { not: null } },
      data: {
        status: "PAID",
        confirmedBy: adminUserId,
        confirmedAt: now,
        adminNote: null,
      },
    });
    if (!changed.count) {
      throw billingError("Pesanan sudah diproses admin lain.", 409, "PURCHASE_RACE");
    }

    await tx.user.update({
      where: { id: purchase.userId },
      data: { purchasedReviewCredits: { increment: purchase.reviewCredits } },
    });
    return { alreadyConfirmed: false as const };
  });
}

export async function rejectManualPurchase(
  purchaseId: string,
  adminUserId: string,
  reason: string,
) {
  const updated = await prisma.manualQuotaPurchase.updateMany({
    where: { id: purchaseId, status: "PENDING" },
    data: {
      status: "REJECTED",
      confirmedBy: adminUserId,
      confirmedAt: new Date(),
      adminNote: reason.trim(),
    },
  });
  if (!updated.count) {
    throw billingError(
      "Pesanan tidak ditemukan atau sudah diproses.",
      409,
      "PURCHASE_NOT_REJECTABLE",
    );
  }
  return { rejected: true as const };
}

