import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(userId = 1): { ctx: TrpcContext } {
  const user: AuthenticatedUser = {
    id: userId,
    openId: `user-${userId}`,
    email: `user${userId}@example.com`,
    name: `User ${userId}`,
    loginMethod: "manus",
    role: "admin",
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
    res: {} as TrpcContext["res"],
  };

  return { ctx };
}

describe("invoices", () => {
  it("should get invoice configuration", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const config = await caller.invoices.getConfiguration();

    expect(config).toBeDefined();
    expect(config.userId).toBe(ctx.user.id);
    expect(config.companyName).toBeDefined();
  });

  it("should update invoice configuration", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const updated = await caller.invoices.updateConfiguration({
      companyName: "Test Company",
      companyTaxId: "12.345.678/0001-90",
    });

    expect(updated.companyName).toBe("Test Company");
    expect(updated.companyTaxId).toBe("12.345.678/0001-90");
  });

  it("should list invoices", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const invoices = await caller.invoices.list();

    expect(Array.isArray(invoices)).toBe(true);
  });

  it("should get invoice statistics", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const stats = await caller.invoices.getStats();

    expect(stats).toBeDefined();
    expect(stats.total).toBeGreaterThanOrEqual(0);
    expect(stats.issued).toBeGreaterThanOrEqual(0);
    expect(stats.draft).toBeGreaterThanOrEqual(0);
    expect(stats.cancelled).toBeGreaterThanOrEqual(0);
  });

  it("should create an invoice", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const invoice = await caller.invoices.create({
      customerId: 1,
      items: [
        {
          productId: 1,
          description: "Test Product",
          quantity: "2",
          unitPrice: "100.00",
          ncm: "12345678",
          cfop: "5102",
        },
      ],
    });

    expect(invoice).toBeDefined();
    expect(invoice.customerId).toBe(1);
    expect(invoice.status).toBe("draft");
    expect(invoice.invoiceNumber).toBeDefined();
  });

  it("should get invoice by id", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const created = await caller.invoices.create({
      customerId: 1,
      items: [
        {
          productId: 1,
          description: "Test Product",
          quantity: "1",
          unitPrice: "50.00",
        },
      ],
    });

    const retrieved = await caller.invoices.get({ id: created.id });

    expect(retrieved).toBeDefined();
    expect(retrieved.id).toBe(created.id);
    expect(retrieved.items).toBeDefined();
    expect(retrieved.items.length).toBe(1);
  });

  it("should update invoice status", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const invoice = await caller.invoices.create({
      customerId: 1,
      items: [
        {
          productId: 1,
          description: "Test Product",
          quantity: "1",
          unitPrice: "100.00",
        },
      ],
    });

    await caller.invoices.updateStatus({
      id: invoice.id,
      status: "issued",
      nfeKey: "12345678901234567890123456789012345678901234",
      nfeProtocol: "123456789012345",
    });

    const updated = await caller.invoices.get({ id: invoice.id });

    expect(updated.status).toBe("issued");
    expect(updated.nfeKey).toBe("12345678901234567890123456789012345678901234");
  });

  it("should get invoices by customer", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const invoices = await caller.invoices.getByCustomer({ customerId: 1 });

    expect(Array.isArray(invoices)).toBe(true);
  });
});
