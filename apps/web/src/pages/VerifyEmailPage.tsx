import { useEffect, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useVerifyEmail } from "../api";
import { AuthLayout } from "../components/auth/AuthLayout";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { getUserErrorMessage } from "../lib/errors";

export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const verify = useVerifyEmail();
  const submittedToken = useRef("");

  useEffect(() => {
    if (token && submittedToken.current !== token) {
      submittedToken.current = token;
      window.history.replaceState(window.history.state, "", "/verify-email");
      verify.mutate(token);
    }
  }, [token, verify]);

  return (
    <AuthLayout>
      <div className="mx-auto max-w-xl rounded-2xl border border-stone-200 bg-white p-8 text-center">
        <h1 className="text-2xl font-semibold">Verifikasi email</h1>
        {verify.isPending && <p className="mt-4 text-slate-600">Memverifikasi tautan...</p>}
        {!token && <p role="alert" className="mt-4 text-red-700">Tautan verifikasi tidak lengkap.</p>}
        {verify.isSuccess && <p role="status" className="mt-4 text-green-800">Email berhasil diverifikasi. Kamu sekarang bisa masuk.</p>}
        {verify.isError && (
          <ErrorAlert
            message={getUserErrorMessage(
              verify.error,
              "Tautan verifikasi tidak valid atau sudah kedaluwarsa.",
            )}
            compact
            className="mt-4 text-left"
          />
        )}
        <Link to="/login" className="mt-6 inline-block rounded-lg bg-[#5044b8] px-5 py-3 text-sm font-semibold text-white">Ke halaman masuk</Link>
      </div>
    </AuthLayout>
  );
}
