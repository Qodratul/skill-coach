import type { Request, Response } from "express";
import { env } from "../../config.js";
import {
  loginAccount,
  googleAuthAccount,
  linkGoogleAccount,
  registerAccount,
  revokeRefreshToken,
  rotateRefreshToken,
} from "./auth.service.js";
import {
  resendEmailVerification,
  verifyEmailAddress,
} from "./email-verification.service.js";

const REFRESH_COOKIE = "skill_coach_refresh";

function setRefreshCookie(res: Response, refreshToken: string | null) {
  const secure =
    env.NODE_ENV === "production" || new URL(env.FRONTEND_URL).protocol === "https:";
  const sameSite = secure ? "None" : "Lax";
  const value = refreshToken ? encodeURIComponent(refreshToken) : "";
  const maxAge = refreshToken ? 7 * 24 * 60 * 60 : 0;
  const cookie = [
    `${REFRESH_COOKIE}=${value}`,
    "Path=/auth",
    "HttpOnly",
    `SameSite=${sameSite}`,
    `Max-Age=${maxAge}`,
    ...(secure ? ["Secure"] : []),
  ].join("; ");
  res.append("Set-Cookie", cookie);
}

function getRefreshCookie(req: Request) {
  const cookieHeader = req.header("cookie");
  const entry = cookieHeader
    ?.split(";")
    .map((value) => value.trim())
    .find((value) => value.startsWith(`${REFRESH_COOKIE}=`));
  if (!entry) return undefined;
  try {
    return decodeURIComponent(entry.slice(REFRESH_COOKIE.length + 1)) || undefined;
  } catch {
    return undefined;
  }
}

export async function registerController(req: Request, res: Response) {
  const result = await registerAccount(req.body);
  res.setHeader("Cache-Control", "no-store");
  res.locals.ok(result, 201);
}

export async function verifyEmailController(req: Request, res: Response) {
  res.setHeader("Cache-Control", "no-store");
  res.locals.ok(await verifyEmailAddress(req.body.token));
}

export async function resendVerificationController(req: Request, res: Response) {
  res.setHeader("Cache-Control", "no-store");
  res.locals.ok(await resendEmailVerification(req.body.email));
}

export async function loginController(req: Request, res: Response) {
  const result = await loginAccount(req.body.email, req.body.password);
  if (!result)
    return res.status(401).json({
      success: false,
      error: { code: "INVALID_CREDENTIALS", message: "Email atau kata sandi salah." },
    });
  setRefreshCookie(res, result.refreshToken);
  res.setHeader("Cache-Control", "no-store");
  const { refreshToken: _refreshToken, ...response } = result;
  res.locals.ok(response);
}

export async function googleAuthController(req: Request, res: Response) {
  const result = await googleAuthAccount(req.body);
  if (!result) {
    return res.status(401).json({
      success: false,
      error: {
        code: "INVALID_GOOGLE_CREDENTIAL",
        message: "Verifikasi akun Google gagal. Silakan coba lagi.",
      },
    });
  }
  setRefreshCookie(res, result.refreshToken);
  res.setHeader("Cache-Control", "no-store");
  const { refreshToken: _refreshToken, ...response } = result;
  res.locals.ok(response, result.isNewUser ? 201 : 200);
}

export async function linkGoogleController(req: Request, res: Response) {
  const userId = (req as Request & { user: { id: string } }).user.id;
  res.locals.ok(await linkGoogleAccount(userId, req.body.credential));
}

export async function refreshController(req: Request, res: Response) {
  res.setHeader("Cache-Control", "no-store");
  const result = await rotateRefreshToken(getRefreshCookie(req) || "");
  if (!result) {
    setRefreshCookie(res, null);
    return res.status(401).json({
      success: false,
      error: { code: "INVALID_REFRESH_TOKEN", message: "Silakan masuk kembali." },
    });
  }
  setRefreshCookie(res, result.refreshToken);
  res.locals.ok({ accessToken: result.accessToken });
}

export async function logoutController(req: Request, res: Response) {
  await revokeRefreshToken(getRefreshCookie(req));
  setRefreshCookie(res, null);
  res.setHeader("Cache-Control", "no-store");
  res.locals.ok({ loggedOut: true });
}
