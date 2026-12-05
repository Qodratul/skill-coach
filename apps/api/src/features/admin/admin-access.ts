import type { NextFunction, Request, Response } from "express";
import { guard, prisma } from "../../app.js";
import { env } from "../../config.js";

export function isAdminEmail(email: string) {
  const allowed = new Set(
    env.ADMIN_EMAILS.split(",")
      .map((value) => value.trim().toLowerCase())
      .filter(Boolean),
  );
  return allowed.has(email.trim().toLowerCase());
}

export function adminGuard(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  return guard(req, res, () => {
    const userId = (req as Request & { user: { id: string } }).user.id;
    void prisma.user
      .findUnique({ where: { id: userId }, select: { email: true } })
      .then((user) => {
        if (!user || !isAdminEmail(user.email)) {
          res.status(403).json({
            success: false,
            error: {
              code: "ADMIN_ACCESS_REQUIRED",
              message: "Akses admin tidak tersedia untuk akun ini.",
            },
          });
          return;
        }
        next();
      })
      .catch(next);
  });
}
