import type { Express } from "express";
import { Router } from "express";
import { z } from "zod";
import { body, handle, requireFrontendOrigin } from "../../app.js";
import { adminGuard } from "./admin-access.js";
import {
  confirmPurchaseController,
  createQuotaPackageController,
  getAdminDashboardController,
  rejectPurchaseController,
  savePaymentSettingsController,
  updateQuotaPackageController,
} from "./admin.controller.js";
import { createQrisUploadUrlController } from "../billing/billing.controller.js";

const packageInput = z.object({
  code: z.string().trim().min(2).max(40).regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(300).optional(),
  reviewCredits: z.number().int().positive().max(10000),
  priceIdr: z.number().int().positive().max(100000000),
});

export function registerRoutes(app: Express) {
  const router = Router();
  router.use((_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
  });
  router.get("/admin/payment-dashboard", adminGuard, handle(getAdminDashboardController));
  router.put(
    "/admin/payment-settings",
    adminGuard,
    requireFrontendOrigin,
    body(
      z.object({
        bankName: z.string().trim().max(100).optional(),
        accountName: z.string().trim().max(100).optional(),
        accountNumber: z.string().trim().max(50).optional(),
        instructions: z.string().trim().max(1000).optional(),
        qrisFileKey: z.string().startsWith("payment-qris/").nullable().optional(),
      }),
    ),
    handle(savePaymentSettingsController),
  );
  router.post(
    "/admin/payment-settings/qris-upload-url",
    adminGuard,
    requireFrontendOrigin,
    body(
      z.object({
        contentType: z.enum(["image/png", "image/jpeg", "image/webp"]),
        size: z.number().int().positive().max(2 * 1024 * 1024),
      }),
    ),
    handle(createQrisUploadUrlController),
  );
  router.post(
    "/admin/quota-packages",
    adminGuard,
    requireFrontendOrigin,
    body(packageInput),
    handle(createQuotaPackageController),
  );
  router.patch(
    "/admin/quota-packages/:id",
    adminGuard,
    requireFrontendOrigin,
    body(
      z.object({
        name: z.string().trim().min(2).max(100).optional(),
        description: z.string().trim().max(300).nullable().optional(),
        reviewCredits: z.number().int().positive().max(10000).optional(),
        priceIdr: z.number().int().positive().max(100000000).optional(),
        active: z.boolean().optional(),
      }).refine((input) => Object.keys(input).length > 0),
    ),
    handle(updateQuotaPackageController),
  );
  router.post(
    "/admin/purchases/:id/confirm",
    adminGuard,
    requireFrontendOrigin,
    handle(confirmPurchaseController),
  );
  router.post(
    "/admin/purchases/:id/reject",
    adminGuard,
    requireFrontendOrigin,
    body(z.object({ reason: z.string().trim().min(3).max(500) })),
    handle(rejectPurchaseController),
  );
  app.use(router);
}
