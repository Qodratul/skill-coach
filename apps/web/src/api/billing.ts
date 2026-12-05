import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AdminPaymentDashboardSchema,
  BillingOverviewSchema,
  PurchaseActionSchema,
  QrisUploadSchema,
  QrisViewSchema,
  QuotaPackageSchema,
} from "@skill-coach/shared";
import { apiFetch, queryRetry } from "./client";
import { keys } from "./keys";

export function useBillingOverview() {
  return useQuery({
    queryKey: keys.billing(),
    queryFn: ({ signal }) =>
      apiFetch("/billing", BillingOverviewSchema, { signal }),
    retry: queryRetry,
  });
}

export function usePurchaseQris(purchaseId: string, enabled = true) {
  return useQuery({
    queryKey: keys.purchaseQris(purchaseId),
    queryFn: ({ signal }) =>
      apiFetch(
        `/billing/purchases/${encodeURIComponent(purchaseId)}/qris`,
        QrisViewSchema,
        { signal },
      ),
    enabled: Boolean(purchaseId) && enabled,
    staleTime: 45_000,
    retry: queryRetry,
  });
}

export function useCreateQuotaPurchase() {
  const client = useQueryClient();
  return useMutation({
    retry: false,
    mutationFn: (input: {
      packageId: string;
      termsVersion: string;
      privacyNoticeVersion: string;
    }) =>
      apiFetch(
        "/billing/purchases",
        BillingOverviewSchema.shape.purchases.element,
        {
          method: "POST",
          body: JSON.stringify(input),
        },
      ),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: keys.billing() });
    },
  });
}

export function useSubmitTransferDetails() {
  const client = useQueryClient();
  return useMutation({
    retry: false,
    mutationFn: (input: {
      purchaseId: string;
      payerName: string;
      transferReference: string;
    }) =>
      apiFetch(
        `/billing/purchases/${encodeURIComponent(input.purchaseId)}/transfer-details`,
        BillingOverviewSchema.shape.purchases.element,
        {
          method: "POST",
          body: JSON.stringify({
            payerName: input.payerName,
            transferReference: input.transferReference,
          }),
        },
      ),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: keys.billing() });
    },
  });
}

export function useAdminPaymentDashboard() {
  return useQuery({
    queryKey: keys.adminPayments(),
    queryFn: ({ signal }) =>
      apiFetch("/admin/payment-dashboard", AdminPaymentDashboardSchema, {
        signal,
      }),
    retry: queryRetry,
  });
}

export function useSaveManualPaymentSettings() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      bankName?: string;
      accountName?: string;
      accountNumber?: string;
      instructions?: string;
      qrisFileKey?: string | null;
    }) =>
      apiFetch(
        "/admin/payment-settings",
        BillingOverviewSchema.shape.paymentSettings.unwrap(),
        {
          method: "PUT",
          body: JSON.stringify(input),
        },
      ),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: keys.adminPayments() });
      void client.invalidateQueries({ queryKey: keys.billing() });
    },
  });
}

export function useCreateQrisUploadUrl() {
  return useMutation({
    retry: false,
    mutationFn: async (file: File) => {
      const upload = await apiFetch(
        "/admin/payment-settings/qris-upload-url",
        QrisUploadSchema,
        {
          method: "POST",
          body: JSON.stringify({ contentType: file.type, size: file.size }),
        },
      );
      const response = await fetch(upload.uploadUrl, {
        method: upload.method,
        headers: upload.headers,
        body: file,
      });
      if (!response.ok) {
        throw new Error(
          "Unggah QRIS gagal. Periksa CORS bucket R2, lalu coba lagi.",
        );
      }
      return { fileKey: upload.fileKey };
    },
  });
}

export function useCreateQuotaPackage() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      code: string;
      name: string;
      description?: string;
      reviewCredits: number;
      priceIdr: number;
    }) =>
      apiFetch("/admin/quota-packages", QuotaPackageSchema, {
        method: "POST",
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: keys.adminPayments() });
      void client.invalidateQueries({ queryKey: keys.billing() });
    },
  });
}

export function useUpdateQuotaPackage() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      id: string;
      name?: string;
      description?: string | null;
      reviewCredits?: number;
      priceIdr?: number;
      active?: boolean;
    }) =>
      apiFetch(
        `/admin/quota-packages/${encodeURIComponent(input.id)}`,
        QuotaPackageSchema,
        {
          method: "PATCH",
          body: JSON.stringify({
            name: input.name,
            description: input.description,
            reviewCredits: input.reviewCredits,
            priceIdr: input.priceIdr,
            active: input.active,
          }),
        },
      ),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: keys.adminPayments() });
      void client.invalidateQueries({ queryKey: keys.billing() });
    },
  });
}

export function useConfirmManualPurchase() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (purchaseId: string) =>
      apiFetch(
        `/admin/purchases/${encodeURIComponent(purchaseId)}/confirm`,
        PurchaseActionSchema,
        { method: "POST" },
      ),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: keys.adminPayments() });
      void client.invalidateQueries({ queryKey: keys.auth.me() });
      void client.invalidateQueries({ queryKey: keys.auth.quota() });
    },
  });
}

export function useRejectManualPurchase() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: { purchaseId: string; reason: string }) =>
      apiFetch(
        `/admin/purchases/${encodeURIComponent(input.purchaseId)}/reject`,
        PurchaseActionSchema,
        { method: "POST", body: JSON.stringify({ reason: input.reason }) },
      ),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: keys.adminPayments() });
      void client.invalidateQueries({ queryKey: keys.billing() });
    },
  });
}
