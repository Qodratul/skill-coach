import type { Request, Response } from "express";
import {
  createManualPurchase,
  createAdminQrisUploadUrl,
  getBillingOverview,
  getPurchaseQris,
  submitTransferDetails,
} from "./billing.service.js";

type AuthedRequest = Request & { user: { id: string } };
const routeId = (req: Request) => {
  const value = req.params.id;
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
};

export async function getBillingController(req: Request, res: Response) {
  res.setHeader("Cache-Control", "no-store");
  res.locals.ok(await getBillingOverview((req as AuthedRequest).user.id));
}

export async function createPurchaseController(req: Request, res: Response) {
  res.setHeader("Cache-Control", "no-store");
  const purchase = await createManualPurchase(
    (req as AuthedRequest).user.id,
    req.body.packageId,
    req.body,
  );
  res.locals.ok(purchase, 201);
}

export async function submitTransferController(req: Request, res: Response) {
  res.setHeader("Cache-Control", "no-store");
  const purchase = await submitTransferDetails(
    (req as AuthedRequest).user.id,
    routeId(req),
    req.body,
  );
  res.locals.ok(purchase);
}

export async function getPurchaseQrisController(req: Request, res: Response) {
  res.setHeader("Cache-Control", "no-store, private");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.locals.ok(
    await getPurchaseQris((req as AuthedRequest).user.id, routeId(req)),
  );
}

export async function createQrisUploadUrlController(req: Request, res: Response) {
  res.setHeader("Cache-Control", "no-store");
  res.locals.ok(
    await createAdminQrisUploadUrl(req.body.contentType, req.body.size),
  );
}
