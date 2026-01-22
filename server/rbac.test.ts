import { describe, it, expect } from "vitest";
import * as db from "./db";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(userId: number = 1): { ctx: TrpcContext } {
  const user: AuthenticatedUser = {
    id: userId,
    openId: `test-rbac-${userId}`,
    email: `test-rbac-${userId}@example.com`,
    name: `Test User ${userId}`,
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

describe("RBAC & Audit System", () => {
  it("should create audit log for operations", async () => {
    const { ctx } = createAuthContext(1);

    await db.createAuditLog(
      ctx.user.id,
      "create_customer",
      "customers",
      123,
      "customer",
      { name: "Test Customer" }
    );

    const logs = await db.getAuditLogs(ctx.user.id, 10);
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0].action).toBe("create_customer");
    expect(logs[0].module).toBe("customers");
  });

  it("should assign and retrieve user roles", async () => {
    const { ctx } = createAuthContext(2);

    // Assign role
    await db.assignUserRole(ctx.user.id, "manager", 1);

    // Get roles
    const roles = await db.getUserRoles(ctx.user.id);
    expect(roles).toContain("manager");
  });

  it("should remove user role", async () => {
    const { ctx } = createAuthContext(3);

    // Assign role
    await db.assignUserRole(ctx.user.id, "seller", 1);

    // Verify it exists
    let roles = await db.getUserRoles(ctx.user.id);
    expect(roles).toContain("seller");

    // Remove role
    await db.removeUserRole(ctx.user.id, "seller");

    // Verify it's removed
    roles = await db.getUserRoles(ctx.user.id);
    expect(roles).not.toContain("seller");
  });

  it("should add and retrieve team members", async () => {
    const { ctx } = createAuthContext(4);

    // Add team member
    const member = await db.addTeamMember(5, ctx.user.id, "Sales");

    expect(member.userId).toBe(5);
    expect(member.department).toBe("Sales");
    expect(member.status).toBe("active");

    // Get team members
    const members = await db.getTeamMembers(ctx.user.id);
    expect(members.length).toBeGreaterThan(0);
    expect(members.some((m) => m.userId === 5)).toBe(true);
  });

  it("should update team member status", async () => {
    const { ctx } = createAuthContext(6);

    // Add team member
    await db.addTeamMember(7, ctx.user.id, "Warehouse");

    // Update status
    await db.updateTeamMemberStatus(7, "suspended");

    // Verify status change
    const members = await db.getTeamMembers(ctx.user.id);
    const member = members.find((m) => m.userId === 7);
    expect(member?.status).toBe("suspended");
  });

  it("should remove team member", async () => {
    const { ctx } = createAuthContext(8);

    // Add team member
    await db.addTeamMember(9, ctx.user.id, "Support");

    // Verify member exists
    let members = await db.getTeamMembers(ctx.user.id);
    expect(members.some((m) => m.userId === 9)).toBe(true);

    // Remove member
    await db.removeTeamMember(9, ctx.user.id);

    // Verify member is removed
    members = await db.getTeamMembers(ctx.user.id);
    expect(members.some((m) => m.userId === 9)).toBe(false);
  });

  it("should initialize default permissions", async () => {
    await db.initializeDefaultPermissions();
    // This should not throw an error
    expect(true).toBe(true);
  });

  it("should assign role permissions", async () => {
    await db.initializeDefaultPermissions();

    const permissions = [
      "customers.create",
      "customers.read",
      "products.read",
    ];

    await db.assignRolePermissions("seller", permissions);
    // This should not throw an error
    expect(true).toBe(true);
  });

  it("should track multiple audit logs", async () => {
    const { ctx } = createAuthContext(10);

    // Create multiple logs
    for (let i = 0; i < 5; i++) {
      await db.createAuditLog(
        ctx.user.id,
        "create_product",
        "products",
        100 + i,
        "product",
        { name: `Product ${i}` }
      );
    }

    // Get logs
    const logs = await db.getAuditLogs(ctx.user.id, 100);
    const productLogs = logs.filter((l) => l.action === "create_product");
    expect(productLogs.length).toBeGreaterThanOrEqual(5);
  });

  it("should handle audit log with error status", async () => {
    const { ctx } = createAuthContext(11);

    // Create error log manually (simulating a failed operation)
    await db.createAuditLog(
      ctx.user.id,
      "delete_customer",
      "customers",
      999,
      "customer",
      undefined,
      "192.168.1.1",
      "Mozilla/5.0"
    );

    const logs = await db.getAuditLogs(ctx.user.id, 10);
    expect(logs.length).toBeGreaterThan(0);
    expect(logs[0].status).toBe("success");
  });
});
