import { describe, it, expect, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(): { ctx: TrpcContext } {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-user",
    email: "test@example.com",
    name: "Test User",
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

describe("Auth Router", () => {
  it("should get current user", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const user = await caller.auth.me();
    expect(user).toBeDefined();
    expect(user?.id).toBe(1);
    expect(user?.email).toBe("test@example.com");
  });
});

describe("Customers Router", () => {
  it("should create a customer", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const timestamp = Date.now();
    const result = await caller.customers.create({
      name: `Test Customer ${timestamp}`,
      email: `customer${timestamp}@example.com`,
      phone: "11999999999",
      address: "Rua Test, 123",
      city: "São Paulo",
      state: "SP",
      zipCode: "01234-567",
      taxId: "12345678901234",
      notes: "Test notes",
    });

    expect(result).toBeDefined();
  });

  it("should list customers", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const customers = await caller.customers.list();
    expect(Array.isArray(customers)).toBe(true);
  });
});

describe("Products Router", () => {
  it("should create a product", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const timestamp = Date.now();
    const result = await caller.products.create({
      name: `Test Product ${timestamp}`,
      description: "A test product",
      sku: `TEST-SKU-${timestamp}`,
      category: "Electronics",
      unitPrice: "99.99",
      minimumStock: 10,
    });

    expect(result).toBeDefined();
  });

  it("should list products", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const products = await caller.products.list();
    expect(Array.isArray(products)).toBe(true);
  });
});

describe("Stock Router", () => {
  it("should get stock movements", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const movements = await caller.stock.movements({});
    expect(Array.isArray(movements)).toBe(true);
  });
});

describe("Sales Router", () => {
  it("should list sales", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const sales = await caller.sales.list();
    expect(Array.isArray(sales)).toBe(true);
  });
});

describe("Recurring Purchases Router", () => {
  it("should list recurring purchases", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const purchases = await caller.recurringPurchases.list();
    expect(Array.isArray(purchases)).toBe(true);
  });
});

describe("Purchase Orders Router", () => {
  it("should list purchase orders", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const orders = await caller.purchaseOrders.list();
    expect(Array.isArray(orders)).toBe(true);
  });
});
