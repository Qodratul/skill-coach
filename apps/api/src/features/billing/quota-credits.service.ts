import type { Prisma } from "@prisma/client";

export type QuotaCreditSource = "MONTHLY" | "PURCHASED";

const quotaError = (limit: number, resetAt: Date) =>
  Object.assign(Error("Kuota review bulanan dan kuota pembelian kamu habis."), {
    status: 429,
    code: "QUOTA_EXCEEDED",
    details: { limit, resetAt: resetAt.toISOString() },
  });

export async function reserveReviewCredit(
  tx: Prisma.TransactionClient,
  userId: string,
  periodStart: Date,
  monthlyLimit: number,
  resetAt: Date,
): Promise<QuotaCreditSource> {
  const quota = await tx.usageQuota.upsert({
    where: { userId_periodStart: { userId, periodStart } },
    create: { userId, periodStart, limitCount: monthlyLimit },
    update: {},
  });
  const monthly = await tx.usageQuota.updateMany({
    where: { userId, periodStart, usedCount: { lt: quota.limitCount } },
    data: { usedCount: { increment: 1 } },
  });
  if (monthly.count) return "MONTHLY";

  const purchased = await tx.user.updateMany({
    where: { id: userId, purchasedReviewCredits: { gt: 0 } },
    data: { purchasedReviewCredits: { decrement: 1 } },
  });
  if (purchased.count) return "PURCHASED";

  throw quotaError(
    quota.limitCount,
    new Date(periodStart.getFullYear(), periodStart.getMonth() + 1, 1),
  );
}

export async function releaseReviewCredit(
  tx: Prisma.TransactionClient,
  userId: string,
  source: QuotaCreditSource,
  periodStart: Date,
) {
  if (source === "PURCHASED") {
    await tx.user.update({
      where: { id: userId },
      data: { purchasedReviewCredits: { increment: 1 } },
    });
    return;
  }

  await tx.usageQuota.updateMany({
    where: { userId, periodStart, usedCount: { gt: 0 } },
    data: { usedCount: { decrement: 1 } },
  });
}
