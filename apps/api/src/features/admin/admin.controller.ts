import type { Request, Response } from "express";
import {
  confirmManualPurchase,
  createQuotaPackage,
  getAdminPaymentDashboard,
  rejectManualPurchase,
  saveManualPaymentSettings,
  updateQuotaPackage,
} from "../billing/billing.service.js";

type AuthedRequest = Request & { user: { id: string } };
const routeId = (req: Request) => {
  const value = req.params.id;
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
};

export async function getAdminDashboardController(_req: Request, res: Response) {
  res.setHeader("Cache-Control", "no-store");
  res.locals.ok(await getAdminPaymentDashboard());
}

export async function savePaymentSettingsController(req: Request, res: Response) {
  res.locals.ok(await saveManualPaymentSettings(req.body));
}

export async function createQuotaPackageController(req: Request, res: Response) {
  res.locals.ok(await createQuotaPackage(req.body), 201);
}

export async function updateQuotaPackageController(req: Request, res: Response) {
  res.locals.ok(await updateQuotaPackage(routeId(req), req.body));
}

export async function confirmPurchaseController(req: Request, res: Response) {
  const admin = req as AuthedRequest;
  res.locals.ok(await confirmManualPurchase(routeId(req), admin.user.id));
}

export async function rejectPurchaseController(req: Request, res: Response) {
  const admin = req as AuthedRequest;
  res.locals.ok(
    await rejectManualPurchase(routeId(req), admin.user.id, req.body.reason),
  );
}
