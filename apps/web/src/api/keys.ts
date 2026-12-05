export const keys = {
  auth: { me: () => ["me"] as const, quota: () => ["quota"] as const },
  billing: () => ["billing"] as const,
  purchaseQris: (purchaseId: string) =>
    ["billing", purchaseId, "qris"] as const,
  adminPayments: () => ["admin-payments"] as const,
  projects: {
    all: () => ["projects"] as const,
    infinite: (filters?: Record<string, unknown>) =>
      ["projects", "list", filters ?? {}] as const,
    detail: (id: string) => ["projects", id] as const,
  },
  versions: {
    detail: (id: string) => ["versions", id] as const,
    preview: (id: string) => ["versions", id, "preview"] as const,
    progress: (projectId: string) =>
      ["projects", projectId, "progress"] as const,
  },
  portfolio: (username: string) => ["portfolio", username] as const,
};
