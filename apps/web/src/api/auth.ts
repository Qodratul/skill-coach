import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AccountExportSchema,
  AuthResultSchema,
  DeletedSchema,
  DeleteAccountInputSchema,
  GoogleAuthInputSchema,
  GoogleAuthResultSchema,
  GoogleLinkResultSchema,
  LoggedOutSchema,
  LoginInputSchema,
  ProfileSchema,
  QuotaSchema,
  RegisterInputSchema,
  RegistrationResultSchema,
  EmailVerificationResultSchema,
  ResendVerificationResultSchema,
  UpdateProfileInputSchema,
  type GoogleAuthInput,
  type DeleteAccountInput,
  type LoginInput,
  type RegisterInput,
  type UpdateProfileInput,
} from "@skill-coach/shared";
import { apiFetch, queryRetry } from "./client";
import { keys } from "./keys";
import { session, useSession } from "./session";

export function useRegister() {
  return useMutation({
    mutationFn: (input: RegisterInput) =>
      apiFetch("/auth/register", RegistrationResultSchema, {
        method: "POST",
        auth: false,
        body: JSON.stringify(RegisterInputSchema.parse(input)),
      }),
  });
}
export function useVerifyEmail() {
  return useMutation({
    mutationFn: (token: string) => apiFetch("/auth/verify-email", EmailVerificationResultSchema, {
      method: "POST", auth: false, body: JSON.stringify({ token }),
    }),
  });
}
export function useResendVerification() {
  return useMutation({
    mutationFn: (email: string) => apiFetch("/auth/resend-verification", ResendVerificationResultSchema, {
      method: "POST", auth: false, body: JSON.stringify({ email }),
    }),
  });
}
export function useLogin() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: LoginInput) =>
      apiFetch("/auth/login", AuthResultSchema, {
        method: "POST",
        auth: false,
        body: JSON.stringify(LoginInputSchema.parse(input)),
      }),
    onSuccess: ({ accessToken }) => {
      session.replace({ accessToken });
      client.clear();
    },
  });
}
export function useGoogleLogin() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: GoogleAuthInput) =>
      apiFetch("/auth/google", GoogleAuthResultSchema, {
        method: "POST",
        auth: false,
        body: JSON.stringify(GoogleAuthInputSchema.parse(input)),
      }),
    onSuccess: ({ accessToken }) => {
      session.replace({ accessToken });
      client.clear();
    },
  });
}
export function useLinkGoogleAccount() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (credential: string) =>
      apiFetch("/auth/google/link", GoogleLinkResultSchema, {
        method: "POST",
        body: JSON.stringify({ credential }),
      }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: keys.auth.me() });
    },
  });
}
export function useLogout() {
  const client = useQueryClient();
  return {
    logout: () => {
      const wasAuthenticated =
        session.hasSession || Boolean(session.accessToken);
      session.replace(null);
      client.clear();
      if (wasAuthenticated) {
        void apiFetch("/auth/logout", LoggedOutSchema, {
          method: "POST",
          auth: false,
          credentials: "include",
        }).catch(() => undefined);
      }
    },
  };
}
export function useProfile(options?: { enabled?: boolean }) {
  useSession();
  const hasSession = Boolean(session.accessToken || session.hasSession);
  return useQuery({
    queryKey: keys.auth.me(),
    queryFn: ({ signal }) => apiFetch("/me", ProfileSchema, { signal }),
    enabled: options?.enabled !== false && hasSession,
    retry: queryRetry,
    staleTime: 1000 * 60 * 5,
  });
}
export function useUpdateProfile() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateProfileInput) =>
      apiFetch("/me", ProfileSchema, {
        method: "PATCH",
        body: JSON.stringify(UpdateProfileInputSchema.parse(input)),
      }),
    onSuccess: (profile) => {
      client.setQueryData(keys.auth.me(), profile);
    },
  });
}
export async function downloadAccountExport() {
  return apiFetch("/me/export", AccountExportSchema);
}
export function useDeleteAccount() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (confirmation: DeleteAccountInput) =>
      apiFetch("/me", DeletedSchema, {
        method: "DELETE",
        body: JSON.stringify(DeleteAccountInputSchema.parse(confirmation)),
      }),
    onSuccess: () => {
      session.replace(null);
      client.clear();
    },
  });
}
export function useQuota(options?: { enabled?: boolean }) {
  useSession();
  const hasSession = Boolean(session.accessToken || session.hasSession);
  return useQuery({
    queryKey: keys.auth.quota(),
    queryFn: ({ signal }) => apiFetch("/me/quota", QuotaSchema, { signal }),
    enabled: options?.enabled !== false && hasSession,
    retry: queryRetry,
    staleTime: 1000 * 60,
  });
}
