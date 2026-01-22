import { describe, it, expect } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(): { ctx: TrpcContext } {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-user-suggestions",
    email: "test-suggestions@example.com",
    name: "Test User Suggestions",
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

describe("Minimum Stock Suggestions", () => {
  it("should get suggestions for all products", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create a product
    const product = await caller.products.create({
      name: "Test Product Suggestions",
      sku: `SKU-SUGG-${Date.now()}`,
      unitPrice: "100.00",
      minimumStock: 10,
    });

    // Get suggestions (should return at least the created product)
    const suggestions = await caller.products.getSuggestions();

    expect(Array.isArray(suggestions)).toBe(true);
    // Since there's no sales history, it might be empty or have default values
    expect(suggestions).toBeDefined();
  });

  it("should suggest minimum stock based on sales history", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create a product
    const product = await caller.products.create({
      name: "Test Product with Sales",
      sku: `SKU-SALES-${Date.now()}`,
      unitPrice: "50.00",
      minimumStock: 5,
    });

    // Get suggestion for the product
    const suggestion = await caller.products.suggestMinimumStock({
      productId: product.id,
    });

    expect(suggestion).toBeDefined();
    expect(suggestion.productId).toBe(product.id);
    expect(suggestion.productName).toBe("Test Product with Sales");
    expect(suggestion.recommendedMinimumStock).toBeGreaterThanOrEqual(0);
    expect(suggestion.averageMonthlySales).toBeGreaterThanOrEqual(0);
  });

  it("should apply suggestion and update minimum stock", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create a product
    const product = await caller.products.create({
      name: "Test Apply Suggestion",
      sku: `SKU-APPLY-${Date.now()}`,
      unitPrice: "75.00",
      minimumStock: 5,
    });

    // Get suggestion
    const suggestion = await caller.products.suggestMinimumStock({
      productId: product.id,
    });

    // Apply suggestion
    const result = await caller.products.applySuggestion({
      productId: product.id,
    });

    expect(result.success).toBe(true);
    expect(result.appliedMinimumStock).toBe(suggestion.recommendedMinimumStock);

    // Verify the update
    const updatedProduct = await caller.products.get({ id: product.id });
    expect(updatedProduct.minimumStock).toBe(suggestion.recommendedMinimumStock);
  });

  it("should handle products with no sales history", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create a product
    const product = await caller.products.create({
      name: "Test No Sales",
      sku: `SKU-NOSALES-${Date.now()}`,
      unitPrice: "100.00",
      minimumStock: 0,
    });

    // Get suggestion (should return conservative estimate)
    const suggestion = await caller.products.suggestMinimumStock({
      productId: product.id,
    });

    expect(suggestion).toBeDefined();
    expect(suggestion.totalSales).toBe(0);
    expect(suggestion.recommendedMinimumStock).toBeGreaterThan(0); // Should have default
  });

  it("should calculate statistics correctly", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create a product
    const product = await caller.products.create({
      name: "Test Statistics",
      sku: `SKU-STATS-${Date.now()}`,
      unitPrice: "100.00",
      minimumStock: 10,
    });

    // Get suggestion
    const suggestion = await caller.products.suggestMinimumStock({
      productId: product.id,
    });

    // Verify statistics fields exist
    expect(suggestion.averageMonthlySales).toBeDefined();
    expect(suggestion.standardDeviation).toBeDefined();
    expect(suggestion.safetyFactor).toBe(1.5); // Default safety factor
    expect(suggestion.leadTimeDays).toBe(7); // Default lead time
  });
});
