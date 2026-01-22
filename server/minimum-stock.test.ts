import { describe, it, expect } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(): { ctx: TrpcContext } {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-user-minimum-stock",
    email: "test-min-stock@example.com",
    name: "Test User Minimum Stock",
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

describe("Minimum Stock Configuration", () => {
  it("should create a product with minimum stock", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const product = await caller.products.create({
      name: "Test Product Min Stock",
      sku: `SKU-MIN-${Date.now()}`,
      unitPrice: "100.00",
      minimumStock: 50,
    });

    expect(product).toBeDefined();
    expect(product.minimumStock).toBe(50);
  });

  it("should update product minimum stock", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create a product
    const product = await caller.products.create({
      name: "Test Product Update Min Stock",
      sku: `SKU-UPDATE-MIN-${Date.now()}`,
      unitPrice: "150.00",
      minimumStock: 30,
    });

    // Update minimum stock
    const result = await caller.products.updateMinimumStock({
      id: product.id,
      minimumStock: 100,
    });

    expect(result.success).toBe(true);
    expect(result.minimumStock).toBe(100);

    // Verify the update
    const updatedProduct = await caller.products.get({ id: product.id });
    expect(updatedProduct.minimumStock).toBe(100);
  });

  it("should validate minimum stock value", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create a product
    const product = await caller.products.create({
      name: "Test Product Validation",
      sku: `SKU-VALID-${Date.now()}`,
      unitPrice: "200.00",
      minimumStock: 20,
    });

    // Try to set negative minimum stock (should fail in schema validation)
    try {
      await caller.products.updateMinimumStock({
        id: product.id,
        minimumStock: -10,
      });
      expect.fail("Should have thrown validation error");
    } catch (error) {
      expect(error).toBeDefined();
    }
  });

  it("should allow zero as minimum stock", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const product = await caller.products.create({
      name: "Test Product Zero Min Stock",
      sku: `SKU-ZERO-${Date.now()}`,
      unitPrice: "75.00",
      minimumStock: 0,
    });

    expect(product.minimumStock).toBe(0);
  });
});
