import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { app, env, token } from "../app.js";

const prisma = new PrismaClient();
const runDatabaseTests = process.env.RUN_INTEGRATION_TESTS === "1";

describe("API auth boundary", () => {
  it("rejects requests without a valid access token", async () => {
    const response = await request(app).get("/me");
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
    expect(response.headers["cache-control"]).toBe("private, no-store");
  });

  it("rejects passwords longer than 128 characters at login", async () => {
    const response = await request(app)
      .post("/auth/login")
      .set("Origin", new URL(env.FRONTEND_URL).origin)
      .send({ email: "long-password@example.invalid", password: "x".repeat(129) });
    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("requires an explicit reauthentication method to delete an account", async () => {
    const accessToken = await token(randomUUID());
    const response = await request(app)
      .delete("/me")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ password: "some-password" });
    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("requires legal acceptance and adult confirmation at registration", async () => {
    const response = await request(app)
      .post("/auth/register")
      .set("Origin", new URL(env.FRONTEND_URL).origin)
      .send({
        email: "privacy-test@example.invalid",
        username: "privacy_test",
        password: "strong-password-123",
        displayName: "Privacy Test",
      });
    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects Google auth requests without a credential", async () => {
    const response = await request(app)
      .post("/auth/google")
      .set("Origin", new URL(env.FRONTEND_URL).origin)
      .send({});
    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("clears malformed refresh cookies as an expired session", async () => {
    const response = await request(app)
      .post("/auth/refresh")
      .set("Origin", new URL(env.FRONTEND_URL).origin)
      .set("Cookie", "skill_coach_refresh=not-a-jwt");
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("INVALID_REFRESH_TOKEN");
    expect(response.headers["set-cookie"]?.[0]).toContain("skill_coach_refresh=");
    expect(response.headers["cache-control"]).toBe("no-store");
  });
});

describe.skipIf(!runDatabaseTests)("tenant isolation", () => {
  const ownerId = randomUUID();
  const otherUserId = randomUUID();
  const projectId = randomUUID();
  let otherUserToken = "";
  let fixtureCreated = false;

  beforeAll(async () => {
    await prisma.user.createMany({
      data: [ownerId, otherUserId].map((id) => ({
        id,
        email: `${id}@test.invalid`,
        username: `u_${id.replaceAll("-", "").slice(0, 20)}`,
        passwordHash: "unused-test-hash",
        displayName: "Tenant test",
        termsVersion: "test-terms",
        termsAcceptedAt: new Date(),
        privacyNoticeVersion: "test-privacy",
        privacyNoticeAcceptedAt: new Date(),
        adultConfirmedAt: new Date(),
      })),
    });
    await prisma.project.create({
      data: {
        id: projectId,
        userId: ownerId,
        title: "Private tenant project",
        skillType: "CODE",
      },
    });
    fixtureCreated = true;
    otherUserToken = await token(otherUserId);
  });

  afterAll(async () => {
    if (fixtureCreated)
      await prisma.user.deleteMany({ where: { id: { in: [ownerId, otherUserId] } } });
    await prisma.$disconnect();
  });

  it("does not allow another tenant to read or mutate a project", async () => {
    const read = await request(app)
      .get(`/projects?cursor=${projectId}`)
      .set("Authorization", `Bearer ${otherUserToken}`);
    expect(read.status).toBe(200);
    expect(read.body.data.items).toHaveLength(0);

    const update = await request(app)
      .patch(`/projects/${projectId}`)
      .set("Authorization", `Bearer ${otherUserToken}`)
      .send({ title: "Changed by another tenant" });
    expect(update.status).toBe(404);

    const stored = await prisma.project.findUnique({ where: { id: projectId } });
    expect(stored?.title).toBe("Private tenant project");
  });
});
