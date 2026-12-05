import type { Express } from "express";
import { Router } from "express";
import { guard, handle, body, prisma } from "../../app.js";
import { getOrCreateMonthlyQuota } from "./user.service.js";
import {
  getProfileController,
  updateProfileController,
  createUploadUrlController,
  deleteAccountController,
  exportAccountController,
} from "./users.controller.js";
import { z } from "zod";
import { SkillField, CritiqueTone } from "@prisma/client";

export function registerRoutes(app: Express) {
  const router = Router();
  router.get("/me/export", guard, handle(exportAccountController));
  router.delete(
    "/me",
    guard,
    body(
      z.discriminatedUnion("method", [
        z.object({ method: z.literal("password"), password: z.string().min(1).max(128) }),
        z.object({ method: z.literal("google"), credential: z.string().min(1).max(10000) }),
      ]),
    ),
    handle(deleteAccountController),
  );
  router.get("/me", guard, handle(getProfileController));
  router.patch(
    "/me",
    guard,
    body(
      z.object({
        displayName: z.string().min(1).max(100).optional(),
        skillField: z.nativeEnum(SkillField).nullable().optional(),
        level: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).nullable().optional(),
        critiqueTone: z.nativeEnum(CritiqueTone).optional(),
      }),
    ),
    handle(updateProfileController),
  );
  router.get(
    "/me/quota",
    guard,
    handle(async (req, res) => {
      const [quota, user] = await Promise.all([
        getOrCreateMonthlyQuota(req.user.id),
        prisma.user.findUniqueOrThrow({
          where: { id: req.user.id },
          select: { purchasedReviewCredits: true },
        }),
      ]);
      res.locals.ok({
        used: quota.usedCount,
        limit: quota.limitCount,
        remaining: Math.max(0, quota.limitCount - quota.usedCount),
        purchasedCredits: user.purchasedReviewCredits,
        resetAt: new Date(
          new Date().getFullYear(),
          new Date().getMonth() + 1,
          1,
        ).toISOString(),
      });
    }),
  );
  router.post(
    "/uploads/presign",
    guard,
    body(
      z.object({
        fileName: z.string().min(1).max(200),
        contentType: z.enum([
          "image/png",
          "image/jpeg",
          "image/webp",
          "text/plain",
          "application/pdf",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        ]),
        size: z
          .number()
          .int()
          .positive()
          .max(5 * 1024 * 1024),
      }),
    ),
    handle(createUploadUrlController),
  );
  app.use(router);
}
