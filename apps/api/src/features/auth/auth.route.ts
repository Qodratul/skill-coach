import type { Express } from "express";
import { Router } from "express";
import { authLimit, body, guard, handle, requireFrontendOrigin } from "../../app.js";
import { z } from "zod";
import { PRIVACY_NOTICE_VERSION, TERMS_VERSION } from "./auth.constants.js";
import { env } from "../../config.js";
import {
  loginController,
  linkGoogleController,
  googleAuthController,
  logoutController,
  refreshController,
  registerController,
  resendVerificationController,
  verifyEmailController,
} from "./auth.controller.js";
import { brevoConfigured } from "./email-verification.service.js";

export function registerRoutes(app: Express) {
  const router = Router();
  router.post(
    "/auth/register",
    authLimit,
    requireFrontendOrigin,
    body(
      z.object({
        email: z.string().email().max(255),
        username: z
          .string()
          .min(3)
          .max(50)
          .regex(/^[a-zA-Z0-9_]+$/),
        password: z.string().min(10).max(128),
        displayName: z.string().min(1).max(100),
        termsVersion: z.literal(TERMS_VERSION),
        privacyNoticeVersion: z.literal(PRIVACY_NOTICE_VERSION),
        adultConfirmed: z.literal(true),
      }),
    ),
    (_req, res, next) => {
      if (!env.OPERATOR_NAME || !env.PRIVACY_EMAIL) {
        return res.status(503).json({
          success: false,
          error: {
            code: "LEGAL_CONTACT_UNCONFIGURED",
            message: "Pendaftaran sementara belum tersedia. Kontak operator belum dikonfigurasi.",
          },
        });
      }
      if (!brevoConfigured()) {
        return res.status(503).json({
          success: false,
          error: {
            code: "EMAIL_VERIFICATION_UNAVAILABLE",
            message: "Pendaftaran email sementara belum tersedia.",
          },
        });
      }
      next();
    },
    handle(registerController),
  );
  router.post(
    "/auth/verify-email",
    authLimit,
    requireFrontendOrigin,
    body(z.object({ token: z.string().min(1).max(200) })),
    handle(verifyEmailController),
  );
  router.post(
    "/auth/resend-verification",
    authLimit,
    requireFrontendOrigin,
    body(z.object({ email: z.string().email().max(255) })),
    handle(resendVerificationController),
  );
  router.post(
    "/auth/google",
    authLimit,
    requireFrontendOrigin,
    body(
      z.object({
        credential: z.string().min(1).max(10000),
        termsVersion: z.literal(TERMS_VERSION).optional(),
        privacyNoticeVersion: z.literal(PRIVACY_NOTICE_VERSION).optional(),
        adultConfirmed: z.literal(true).optional(),
      }),
    ),
    handle(googleAuthController),
  );
  router.post(
    "/auth/login",
    authLimit,
    requireFrontendOrigin,
    body(z.object({ email: z.string().email().max(255), password: z.string().max(128) })),
    handle(loginController),
  );
  router.post(
    "/auth/google/link",
    authLimit,
    guard,
    requireFrontendOrigin,
    body(z.object({ credential: z.string().min(1).max(10000) })),
    handle(linkGoogleController),
  );
  router.post(
    "/auth/refresh",
    authLimit,
    requireFrontendOrigin,
    handle(refreshController),
  );
  router.post(
    "/auth/logout",
    authLimit,
    requireFrontendOrigin,
    handle(logoutController),
  );
  app.use(router);
}
