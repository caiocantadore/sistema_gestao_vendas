import { describe, it, expect } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(): { ctx: TrpcContext } {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-user-alerts",
    email: "test-alerts@example.com",
    name: "Test User Alerts",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };

  return { ctx };
}

describe("Stock Alerts Router", () => {
  it("should list stock alerts", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const alerts = await caller.stockAlerts.list({});
    expect(Array.isArray(alerts)).toBe(true);
  });

  it("should get active stock alerts", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const alerts = await caller.stockAlerts.getActive();
    expect(Array.isArray(alerts)).toBe(true);
  });

  it("should get alert statistics", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const stats = await caller.stockAlerts.stats();
    expect(stats).toBeDefined();
    expect(stats.total).toBeGreaterThanOrEqual(0);
    expect(stats.active).toBeGreaterThanOrEqual(0);
    expect(stats.critical).toBeGreaterThanOrEqual(0);
    expect(stats.low).toBeGreaterThanOrEqual(0);
  });

  it("should check and create stock alerts", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.stockAlerts.checkAndCreate();
    expect(result.success).toBe(true);
    expect(result.alertsCreated).toBeGreaterThanOrEqual(0);
  });
});
