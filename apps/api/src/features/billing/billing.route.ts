import type { Express } from "express";
import { Router } from "express";
import { z } from "zod";
import { body, guard, handle, requireFrontendOrigin } from "../../app.js";
import { PRIVACY_NOTICE_VERSION, TERMS_VERSION } from "../auth/auth.constants.js";
import {
  createPurchaseController,
  getBillingController,
  getPurchaseQrisController,
  submitTransferController,
} from "./billing.controller.js";

export function registerRoutes(app: Express) {
  const router = Router();
  router.get("/billing", guard, handle(getBillingController));
  router.get(
    "/billing/purchases/:id/qris",
    guard,
    handle(getPurchaseQrisController),
  );
  router.post(
    "/billing/purchases",
    guard,
    requireFrontendOrigin,
    body(
      z.object({
        packageId: z.string().uuid(),
        termsVersion: z.literal(TERMS_VERSION),
        privacyNoticeVersion: z.literal(PRIVACY_NOTICE_VERSION),
      }),
    ),
    handle(createPurchaseController),
  );
  router.post(
    "/billing/purchases/:id/transfer-details",
    guard,
    requireFrontendOrigin,
    body(
      z.object({
        payerName: z.string().trim().min(2).max(100),
        transferReference: z.string().trim().min(3).max(150),
      }),
    ),
    handle(submitTransferController),
  );
  app.use(router);
}
