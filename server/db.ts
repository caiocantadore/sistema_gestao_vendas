import { eq, and, desc, gte, lte, like, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { 
  InsertUser, users, 
  Customer, InsertCustomer, customers,
  Product, InsertProduct, products,
  Stock, InsertStock, stock,
  StockMovement, InsertStockMovement, stockMovements,
  Sale, InsertSale, sales,
  SaleItem, InsertSaleItem, saleItems,
  RecurringPurchase, InsertRecurringPurchase, recurringPurchases,
  PurchaseOrder, InsertPurchaseOrder, purchaseOrders,
  PurchaseOrderItem, InsertPurchaseOrderItem, purchaseOrderItems,
  StockAlert, InsertStockAlert, stockAlerts,
  UserRole, InsertUserRole, userRoles,
  Permission, InsertPermission, permissions,
  RolePermission, InsertRolePermission, rolePermissions,
  AuditLog, InsertAuditLog, auditLog,
  TeamMember, InsertTeamMember, teamMembers,
  AlertConfiguration, InsertAlertConfiguration, alertConfigurations,
  Notification, InsertNotification, notifications,
  NotificationPreference, InsertNotificationPreference, notificationPreferences,
  Invoice, InsertInvoice, invoices,
  InvoiceItem, InsertInvoiceItem, invoiceItems,
  InvoiceConfiguration, InsertInvoiceConfiguration, invoiceConfigurations,
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ==================== CUSTOMERS ====================

export async function createCustomer(data: InsertCustomer) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(customers).values(data);
  return result;
}

export async function getCustomers(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.select().from(customers).where(eq(customers.userId, userId));
}

export async function getCustomerById(id: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.select().from(customers)
    .where(and(eq(customers.id, id), eq(customers.userId, userId)))
    .limit(1);
  
  return result.length > 0 ? result[0] : null;
}

export async function updateCustomer(id: number, userId: number, data: Partial<InsertCustomer>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.update(customers)
    .set(data)
    .where(and(eq(customers.id, id), eq(customers.userId, userId)));
}

export async function deleteCustomer(id: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.delete(customers)
    .where(and(eq(customers.id, id), eq(customers.userId, userId)));
}

// ==================== PRODUCTS ====================

export async function createProduct(data: InsertProduct) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(products).values(data);
  
  const result = await db.select().from(products)
    .where(and(eq(products.userId, data.userId), eq(products.sku, data.sku)))
    .limit(1);
  
  return result.length > 0 ? result[0] : null;
}

export async function getProducts(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.select().from(products).where(eq(products.userId, userId));
}

export async function getProductById(id: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.select().from(products)
    .where(and(eq(products.id, id), eq(products.userId, userId)))
    .limit(1);
  
  return result.length > 0 ? result[0] : null;
}

export async function updateProduct(id: number, userId: number, data: Partial<InsertProduct>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.update(products)
    .set(data)
    .where(and(eq(products.id, id), eq(products.userId, userId)));
}

// ==================== STOCK ====================

export async function getOrCreateStock(userId: number, productId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  let stockRecord = await db.select().from(stock)
    .where(and(eq(stock.userId, userId), eq(stock.productId, productId)))
    .limit(1);
  
  if (stockRecord.length === 0) {
    await db.insert(stock).values({ userId, productId, quantity: 0 });
    stockRecord = await db.select().from(stock)
      .where(and(eq(stock.userId, userId), eq(stock.productId, productId)))
      .limit(1);
  }
  
  return stockRecord[0];
}

export async function getStockByProduct(productId: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.select().from(stock)
    .where(and(eq(stock.productId, productId), eq(stock.userId, userId)))
    .limit(1);
  
  return result.length > 0 ? result[0] : null;
}

export async function updateStockQuantity(userId: number, productId: number, quantity: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.update(stock)
    .set({ quantity })
    .where(and(eq(stock.userId, userId), eq(stock.productId, productId)));
}

export async function getStockMovements(userId: number, productId?: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  if (productId) {
    return await db.select().from(stockMovements)
      .where(and(eq(stockMovements.userId, userId), eq(stockMovements.productId, productId)))
      .orderBy(desc(stockMovements.createdAt));
  }
  
  return await db.select().from(stockMovements)
    .where(eq(stockMovements.userId, userId))
    .orderBy(desc(stockMovements.createdAt));
}

export async function createStockMovement(data: InsertStockMovement) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.insert(stockMovements).values(data);
}

// ==================== SALES ====================

export async function createSale(data: InsertSale) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(sales).values(data);
  return result;
}

export async function getSales(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.select().from(sales)
    .where(eq(sales.userId, userId))
    .orderBy(desc(sales.createdAt));
}

export async function getSaleById(id: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.select().from(sales)
    .where(and(eq(sales.id, id), eq(sales.userId, userId)))
    .limit(1);
  
  return result.length > 0 ? result[0] : null;
}

export async function getSaleItems(saleId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.select().from(saleItems).where(eq(saleItems.saleId, saleId));
}

export async function createSaleItem(data: InsertSaleItem) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.insert(saleItems).values(data);
}

export async function updateSale(id: number, userId: number, data: Partial<InsertSale>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.update(sales)
    .set(data)
    .where(and(eq(sales.id, id), eq(sales.userId, userId)));
}

// ==================== RECURRING PURCHASES ====================

export async function createRecurringPurchase(data: InsertRecurringPurchase) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.insert(recurringPurchases).values(data);
}

export async function getRecurringPurchases(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.select().from(recurringPurchases)
    .where(eq(recurringPurchases.userId, userId));
}

export async function getRecurringPurchaseById(id: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.select().from(recurringPurchases)
    .where(and(eq(recurringPurchases.id, id), eq(recurringPurchases.userId, userId)))
    .limit(1);
  
  return result.length > 0 ? result[0] : null;
}

export async function updateRecurringPurchase(id: number, userId: number, data: Partial<InsertRecurringPurchase>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.update(recurringPurchases)
    .set(data)
    .where(and(eq(recurringPurchases.id, id), eq(recurringPurchases.userId, userId)));
}

export async function getRecurringPurchasesToExecute() {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const now = new Date();
  return await db.select().from(recurringPurchases)
    .where(and(
      eq(recurringPurchases.status, "active"),
      lte(recurringPurchases.nextExecutionDate, now)
    ));
}

// ==================== PURCHASE ORDERS ====================

export async function createPurchaseOrder(data: InsertPurchaseOrder) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.insert(purchaseOrders).values(data);
}

export async function getPurchaseOrders(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.select().from(purchaseOrders)
    .where(eq(purchaseOrders.userId, userId))
    .orderBy(desc(purchaseOrders.createdAt));
}

export async function getPurchaseOrderById(id: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.select().from(purchaseOrders)
    .where(and(eq(purchaseOrders.id, id), eq(purchaseOrders.userId, userId)))
    .limit(1);
  
  return result.length > 0 ? result[0] : null;
}

export async function getPurchaseOrderItems(purchaseOrderId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.select().from(purchaseOrderItems)
    .where(eq(purchaseOrderItems.purchaseOrderId, purchaseOrderId));
}

export async function createPurchaseOrderItem(data: InsertPurchaseOrderItem) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.insert(purchaseOrderItems).values(data);
}

export async function updatePurchaseOrder(id: number, userId: number, data: Partial<InsertPurchaseOrder>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.update(purchaseOrders)
    .set(data)
    .where(and(eq(purchaseOrders.id, id), eq(purchaseOrders.userId, userId)));
}


// Stock Alerts functions
export async function createStockAlert(data: InsertStockAlert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.insert(stockAlerts).values(data);
}

export async function getStockAlerts(userId: number, status?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  if (status) {
    return await db.select().from(stockAlerts)
      .where(and(
        eq(stockAlerts.userId, userId),
        eq(stockAlerts.status as any, status)
      ));
  }
  
  return await db.select().from(stockAlerts)
    .where(eq(stockAlerts.userId, userId));
}

export async function getActiveStockAlerts(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.select().from(stockAlerts)
    .where(and(
      eq(stockAlerts.userId, userId),
      eq(stockAlerts.status as any, "active")
    ));
}

export async function checkAndCreateStockAlerts(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Get all products with their stock levels
  const productsWithStock = await db.select({
    productId: products.id,
    productName: products.name,
    minimumStock: products.minimumStock,
    currentStock: stock.quantity,
  })
  .from(products)
  .leftJoin(stock, eq(products.id, stock.productId))
  .where(eq(products.userId, userId));
  
  const alerts = [];
  
  for (const item of productsWithStock) {
    const currentStock = item.currentStock || 0;
    const minimumStock = item.minimumStock || 0;
    
    // Check if stock is below minimum
    if (currentStock < minimumStock) {
      // Check if alert already exists
      const existingAlert = await db.select().from(stockAlerts)
        .where(and(
          eq(stockAlerts.productId, item.productId),
          eq(stockAlerts.status, "active")
        ))
        .limit(1);
      
      if (existingAlert.length === 0) {
        // Determine alert type based on stock level
        const alertType = currentStock === 0 ? "critical_stock" : "low_stock";
        
        const result = await db.insert(stockAlerts).values({
          userId,
          productId: item.productId,
          currentStock,
          minimumStock,
          alertType,
          status: "active",
          notificationSent: false,
        });
        
        alerts.push({
          productId: item.productId,
          productName: item.productName,
          alertType,
          currentStock,
          minimumStock,
        });
      }
    }
  }
  
  return alerts;
}

export async function updateStockAlert(id: number, userId: number, data: Partial<InsertStockAlert>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.update(stockAlerts)
    .set(data)
    .where(and(eq(stockAlerts.id, id), eq(stockAlerts.userId, userId)));
}

export async function resolveStockAlert(id: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.update(stockAlerts)
    .set({ status: "resolved", resolvedAt: new Date() })
    .where(and(eq(stockAlerts.id, id), eq(stockAlerts.userId, userId)));
}

export async function dismissStockAlert(id: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.update(stockAlerts)
    .set({ status: "dismissed", dismissedAt: new Date() })
    .where(and(eq(stockAlerts.id, id), eq(stockAlerts.userId, userId)));
}

export async function getAlertStats(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const alerts = await db.select().from(stockAlerts)
    .where(eq(stockAlerts.userId, userId));
  
  const stats = {
    total: alerts.length,
    active: alerts.filter(a => a.status === "active").length,
    critical: alerts.filter(a => a.alertType === "critical_stock" && a.status === "active").length,
    low: alerts.filter(a => a.alertType === "low_stock" && a.status === "active").length,
  };
  
  return stats;
}


// ==================== SALES ANALYTICS ====================

export interface SalesAnalysis {
  productId: number;
  productName: string;
  totalSales: number;
  averageMonthlySales: number;
  minDailyConsumption: number;
  maxDailyConsumption: number;
  standardDeviation: number;
  recommendedMinimumStock: number;
  safetyFactor: number;
  leadTimeDays: number;
}

export async function analyzeSalesHistory(userId: number, productId: number, monthsBack: number = 6): Promise<SalesAnalysis | null> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Get product info
  const product = await db.select().from(products)
    .where(and(eq(products.id, productId), eq(products.userId, userId)))
    .limit(1);

  if (product.length === 0) return null;

  // Calculate date range (last N months)
  const endDate = new Date();
  const startDate = new Date();
  startDate.setMonth(startDate.getMonth() - monthsBack);

  // Get sales data for the product
  const salesData = await db.select({
    createdAt: sales.createdAt,
    quantity: saleItems.quantity,
  })
  .from(sales)
  .innerJoin(saleItems, eq(sales.id, saleItems.saleId))
  .where(and(
    eq(sales.userId, userId),
    eq(saleItems.productId, productId),
    sql`${sales.createdAt} >= ${startDate}`,
    sql`${sales.createdAt} <= ${endDate}`
  ));

  if (salesData.length === 0) {
    // No sales history - return conservative estimate
    return {
      productId,
      productName: product[0].name,
      totalSales: 0,
      averageMonthlySales: 0,
      minDailyConsumption: 0,
      maxDailyConsumption: 0,
      standardDeviation: 0,
      recommendedMinimumStock: 10, // Conservative default
      safetyFactor: 1.5,
      leadTimeDays: 7,
    };
  }

  // Aggregate sales by day
  const dailySales = new Map<string, number>();
  for (const sale of salesData) {
    const dateKey = sale.createdAt.toISOString().split('T')[0];
    dailySales.set(dateKey, (dailySales.get(dateKey) || 0) + sale.quantity);
  }

  const dailyQuantities = Array.from(dailySales.values());
  const totalDays = Math.floor((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
  const totalMonths = monthsBack;

  // Calculate statistics
  const totalSales = dailyQuantities.reduce((a, b) => a + b, 0);
  const averageDailySales = totalSales / Math.max(totalDays, 1);
  const averageMonthlySales = totalSales / totalMonths;
  const minDailyConsumption = Math.min(...dailyQuantities);
  const maxDailyConsumption = Math.max(...dailyQuantities);

  // Calculate standard deviation
  const mean = averageDailySales;
  const variance = dailyQuantities.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / dailyQuantities.length;
  const standardDeviation = Math.sqrt(variance);

  // Calculate recommended minimum stock
  // Formula: (Average Daily Sales × Lead Time) + (Standard Deviation × Safety Factor)
  const leadTimeDays = 7; // Typical lead time for restocking
  const safetyFactor = 1.5; // 1.5 standard deviations for 93% service level
  const recommendedMinimumStock = Math.ceil(
    (averageDailySales * leadTimeDays) + (standardDeviation * safetyFactor)
  );

  return {
    productId,
    productName: product[0].name,
    totalSales,
    averageMonthlySales: Math.round(averageMonthlySales * 100) / 100,
    minDailyConsumption,
    maxDailyConsumption,
    standardDeviation: Math.round(standardDeviation * 100) / 100,
    recommendedMinimumStock: Math.max(recommendedMinimumStock, 1), // At least 1 unit
    safetyFactor,
    leadTimeDays,
  };
}

export async function getMinimumStockSuggestions(userId: number): Promise<SalesAnalysis[]> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Get all active products
  const userProducts = await db.select().from(products)
    .where(eq(products.userId, userId));

  const suggestions: SalesAnalysis[] = [];

  for (const product of userProducts) {
    const analysis = await analyzeSalesHistory(userId, product.id, 6);
    if (analysis) {
      suggestions.push(analysis);
    }
  }

  // Sort by recommended minimum stock (highest first)
  return suggestions.sort((a, b) => b.recommendedMinimumStock - a.recommendedMinimumStock);
}


// ==================== RBAC & AUDIT ====================

export async function createAuditLog(
  userId: number,
  action: string,
  module: string,
  entityId?: number,
  entityType?: string,
  changes?: Record<string, unknown>,
  ipAddress?: string,
  userAgent?: string
): Promise<void> {
  const db = await getDb();
  if (!db) return;

  try {
    await db.insert(auditLog).values({
      userId,
      action,
      module,
      entityId,
      entityType,
      changes: changes ? JSON.stringify(changes) : null,
      ipAddress,
      userAgent,
      status: "success",
    });
  } catch (error) {
    console.error("[Audit] Failed to create log:", error);
  }
}

export async function getAuditLogs(
  userId: number,
  limit: number = 100,
  offset: number = 0
): Promise<AuditLog[]> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.select().from(auditLog)
    .where(eq(auditLog.userId, userId))
    .orderBy(desc(auditLog.createdAt))
    .limit(limit)
    .offset(offset);
}

export async function getUserRoles(userId: number): Promise<string[]> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const roles = await db.select({ role: userRoles.role })
    .from(userRoles)
    .where(eq(userRoles.userId, userId));

  return roles.map(r => r.role);
}

export async function assignUserRole(
  userId: number,
  role: string,
  assignedBy: number
): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Check if role already exists
  const existing = await db.select().from(userRoles)
    .where(and(eq(userRoles.userId, userId), eq(userRoles.role, role as any)))
    .limit(1);

  if (existing.length === 0) {
    await db.insert(userRoles).values({
      userId,
      role: role as any,
      assignedBy,
    });
  }
}

export async function removeUserRole(userId: number, role: string): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(userRoles)
    .where(and(eq(userRoles.userId, userId), eq(userRoles.role, role as any)));
}

export async function hasPermission(userId: number, permissionName: string): Promise<boolean> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Get user roles
  const userRolesList = await getUserRoles(userId);

  // Check if any role has the permission
  for (const role of userRolesList) {
    const perm = await db.select().from(rolePermissions)
      .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
      .where(and(
        eq(rolePermissions.role, role as any),
        eq(permissions.name, permissionName)
      ))
      .limit(1);

    if (perm.length > 0) {
      return true;
    }
  }

  return false;
}

export async function getTeamMembers(ownerUserId: number): Promise<TeamMember[]> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.select().from(teamMembers)
    .where(eq(teamMembers.ownerUserId, ownerUserId))
    .orderBy(desc(teamMembers.joinedAt));
}

export async function addTeamMember(
  userId: number,
  ownerUserId: number,
  department?: string
): Promise<TeamMember> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(teamMembers).values({
    userId,
    ownerUserId,
    department,
  });

  const member = await db.select().from(teamMembers)
    .where(eq(teamMembers.userId, userId))
    .limit(1);

  return member[0];
}

export async function removeTeamMember(userId: number, ownerUserId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(teamMembers)
    .where(and(eq(teamMembers.userId, userId), eq(teamMembers.ownerUserId, ownerUserId)));
}

export async function updateTeamMemberStatus(
  userId: number,
  status: "active" | "inactive" | "suspended"
): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(teamMembers)
    .set({ status, updatedAt: new Date() })
    .where(eq(teamMembers.userId, userId));
}

export async function initializeDefaultPermissions(): Promise<void> {
  const db = await getDb();
  if (!db) return;

  const defaultPermissions = [
    // Customers
    { name: "customers.create", description: "Criar cliente", module: "customers", action: "create" },
    { name: "customers.read", description: "Visualizar cliente", module: "customers", action: "read" },
    { name: "customers.update", description: "Editar cliente", module: "customers", action: "update" },
    { name: "customers.delete", description: "Deletar cliente", module: "customers", action: "delete" },
    // Products
    { name: "products.create", description: "Criar produto", module: "products", action: "create" },
    { name: "products.read", description: "Visualizar produto", module: "products", action: "read" },
    { name: "products.update", description: "Editar produto", module: "products", action: "update" },
    { name: "products.delete", description: "Deletar produto", module: "products", action: "delete" },
    // Sales
    { name: "sales.create", description: "Criar venda", module: "sales", action: "create" },
    { name: "sales.read", description: "Visualizar venda", module: "sales", action: "read" },
    { name: "sales.update", description: "Editar venda", module: "sales", action: "update" },
    { name: "sales.delete", description: "Deletar venda", module: "sales", action: "delete" },
    // Stock
    { name: "stock.read", description: "Visualizar estoque", module: "stock", action: "read" },
    { name: "stock.update", description: "Atualizar estoque", module: "stock", action: "update" },
    // Users
    { name: "users.manage", description: "Gerenciar usuários", module: "users", action: "update" },
    { name: "audit.read", description: "Visualizar auditoria", module: "audit", action: "read" },
  ];

  for (const perm of defaultPermissions) {
    try {
      const existing = await db.select().from(permissions)
        .where(eq(permissions.name, perm.name))
        .limit(1);

      if (existing.length === 0) {
        await db.insert(permissions).values(perm);
      }
    } catch (error) {
      console.error("[Permissions] Failed to insert:", error);
    }
  }
}

export async function assignRolePermissions(role: string, permissionNames: string[]): Promise<void> {
  const db = await getDb();
  if (!db) return;

  for (const permName of permissionNames) {
    try {
      const perm = await db.select().from(permissions)
        .where(eq(permissions.name, permName))
        .limit(1);

      if (perm.length > 0) {
        const existing = await db.select().from(rolePermissions)
          .where(and(eq(rolePermissions.role, role as any), eq(rolePermissions.permissionId, perm[0].id)))
          .limit(1);

        if (existing.length === 0) {
          await db.insert(rolePermissions).values({
            role: role as any,
            permissionId: perm[0].id,
          });
        }
      }
    } catch (error) {
      console.error("[RolePermissions] Failed to assign:", error);
    }
  }
}


// ==================== NOTIFICATIONS ====================

export async function createAlertConfiguration(
  config: InsertAlertConfiguration
): Promise<AlertConfiguration> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(alertConfigurations).values(config);
  
  const result = await db.select().from(alertConfigurations)
    .where(and(
      eq(alertConfigurations.userId, config.userId),
      eq(alertConfigurations.name, config.name)
    ))
    .limit(1);

  return result[0];
}

export async function getAlertConfigurations(userId: number): Promise<AlertConfiguration[]> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.select().from(alertConfigurations)
    .where(eq(alertConfigurations.userId, userId))
    .orderBy(desc(alertConfigurations.createdAt));
}

export async function updateAlertConfiguration(
  id: number,
  userId: number,
  updates: Partial<InsertAlertConfiguration>
): Promise<AlertConfiguration> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(alertConfigurations)
    .set({ ...updates, updatedAt: new Date() })
    .where(and(eq(alertConfigurations.id, id), eq(alertConfigurations.userId, userId)));

  const result = await db.select().from(alertConfigurations)
    .where(eq(alertConfigurations.id, id))
    .limit(1);

  return result[0];
}

export async function deleteAlertConfiguration(id: number, userId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(alertConfigurations)
    .where(and(eq(alertConfigurations.id, id), eq(alertConfigurations.userId, userId)));
}

export async function createNotification(
  notification: InsertNotification
): Promise<Notification> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(notifications).values(notification);
  
  const result = await db.select().from(notifications)
    .where(and(
      eq(notifications.userId, notification.userId),
      eq(notifications.recipient, notification.recipient),
      eq(notifications.eventType, notification.eventType)
    ))
    .orderBy(desc(notifications.createdAt))
    .limit(1);

  return result[0];
}

export async function getNotifications(
  userId: number,
  limit = 100,
  offset = 0
): Promise<Notification[]> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.select().from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt))
    .limit(limit)
    .offset(offset);
}

export async function updateNotificationStatus(
  id: number,
  status: "pending" | "sent" | "failed" | "delivered",
  failureReason?: string
): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(notifications)
    .set({
      status,
      failureReason,
      sentAt: status === "sent" || status === "delivered" ? new Date() : undefined,
      updatedAt: new Date(),
    })
    .where(eq(notifications.id, id));
}

export async function getOrCreateNotificationPreferences(
  userId: number
): Promise<NotificationPreference> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const existing = await db.select().from(notificationPreferences)
    .where(eq(notificationPreferences.userId, userId))
    .limit(1);

  if (existing.length > 0) {
    return existing[0];
  }

  await db.insert(notificationPreferences).values({
    userId,
  });

  const result = await db.select().from(notificationPreferences)
    .where(eq(notificationPreferences.userId, userId))
    .limit(1);

  return result[0];
}

export async function updateNotificationPreferences(
  userId: number,
  preferences: Partial<InsertNotificationPreference>
): Promise<NotificationPreference> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(notificationPreferences)
    .set({ ...preferences, updatedAt: new Date() })
    .where(eq(notificationPreferences.userId, userId));

  const result = await db.select().from(notificationPreferences)
    .where(eq(notificationPreferences.userId, userId))
    .limit(1);

  return result[0];
}

export async function shouldSendNotification(
  userId: number,
  channel: "email" | "sms" | "whatsapp" | "in_app"
): Promise<boolean> {
  const prefs = await getOrCreateNotificationPreferences(userId);

  if (channel === "email" && !prefs.emailNotifications) return false;
  if (channel === "sms" && !prefs.smsNotifications) return false;
  if (channel === "whatsapp" && !prefs.whatsappNotifications) return false;
  if (channel === "in_app" && !prefs.inAppNotifications) return false;

  // Check quiet hours
  if (prefs.quietHours) {
    try {
      const hours = JSON.parse(prefs.quietHours);
      const now = new Date();
      const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

      if (currentTime >= hours.start && currentTime < hours.end) {
        return false;
      }
    } catch (e) {
      console.error("[Notifications] Error parsing quiet hours:", e);
    }
  }

  return true;
}

export async function getNotificationStats(userId: number): Promise<{
  total: number;
  sent: number;
  failed: number;
  pending: number;
}> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const allNotifications = await db.select().from(notifications)
    .where(eq(notifications.userId, userId));

  return {
    total: allNotifications.length,
    sent: allNotifications.filter(n => n.status === "sent").length,
    failed: allNotifications.filter(n => n.status === "failed").length,
    pending: allNotifications.filter(n => n.status === "pending").length,
  };
}


// ==================== INVOICES (NOTAS FISCAIS) ====================

export async function getOrCreateInvoiceConfiguration(userId: number): Promise<InvoiceConfiguration> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const existing = await db.select().from(invoiceConfigurations)
    .where(eq(invoiceConfigurations.userId, userId))
    .limit(1);

  if (existing.length > 0) {
    return existing[0];
  }

  // Create default configuration
  await db.insert(invoiceConfigurations).values({
    userId,
    companyName: "Minha Empresa",
    companyTaxId: "00.000.000/0000-00",
    companyAddress: "Endereço não configurado",
    companyCity: "Cidade",
    companyState: "SP",
    companyZipCode: "00000-000",
  });

  const result = await db.select().from(invoiceConfigurations)
    .where(eq(invoiceConfigurations.userId, userId))
    .limit(1);

  return result[0];
}

export async function updateInvoiceConfiguration(
  userId: number,
  updates: Partial<InsertInvoiceConfiguration>
): Promise<InvoiceConfiguration> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(invoiceConfigurations)
    .set({ ...updates, updatedAt: new Date() })
    .where(eq(invoiceConfigurations.userId, userId));

  return await getOrCreateInvoiceConfiguration(userId);
}

export async function createInvoice(invoice: InsertInvoice): Promise<Invoice> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(invoices).values(invoice);
  
  const result = await db.select().from(invoices)
    .where(eq(invoices.invoiceNumber, invoice.invoiceNumber))
    .limit(1);

  return result[0];
}

export async function getInvoiceById(id: number, userId: number): Promise<Invoice | undefined> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.select().from(invoices)
    .where(and(eq(invoices.id, id), eq(invoices.userId, userId)))
    .limit(1);

  return result[0];
}

export async function getInvoices(userId: number, limit = 100, offset = 0): Promise<Invoice[]> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.select().from(invoices)
    .where(eq(invoices.userId, userId))
    .orderBy(desc(invoices.issueDate))
    .limit(limit)
    .offset(offset);
}

export async function getInvoicesByCustomer(customerId: number, userId: number): Promise<Invoice[]> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.select().from(invoices)
    .where(and(eq(invoices.customerId, customerId), eq(invoices.userId, userId)))
    .orderBy(desc(invoices.issueDate));
}

export async function updateInvoiceStatus(
  id: number,
  userId: number,
  status: "draft" | "issued" | "cancelled" | "replaced",
  nfeKey?: string,
  nfeProtocol?: string
): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(invoices)
    .set({
      status,
      nfeKey,
      nfeProtocol,
      updatedAt: new Date(),
    })
    .where(and(eq(invoices.id, id), eq(invoices.userId, userId)));
}

export async function createInvoiceItem(item: InsertInvoiceItem): Promise<InvoiceItem> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(invoiceItems).values(item);
  
  const result = await db.select().from(invoiceItems)
    .where(eq(invoiceItems.invoiceId, item.invoiceId))
    .orderBy(desc(invoiceItems.createdAt))
    .limit(1);

  return result[0];
}

export async function getInvoiceItems(invoiceId: number): Promise<InvoiceItem[]> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.select().from(invoiceItems)
    .where(eq(invoiceItems.invoiceId, invoiceId));
}

export async function getNextInvoiceNumber(userId: number): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const config = await getOrCreateInvoiceConfiguration(userId);
  return config.nextInvoiceNumber;
}

export async function incrementInvoiceNumber(userId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const config = await getOrCreateInvoiceConfiguration(userId);
  await db.update(invoiceConfigurations)
    .set({ nextInvoiceNumber: config.nextInvoiceNumber + 1 })
    .where(eq(invoiceConfigurations.userId, userId));
}

export async function getInvoiceStats(userId: number): Promise<{
  total: number;
  issued: number;
  draft: number;
  cancelled: number;
  totalAmount: string;
}> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const allInvoices = await db.select().from(invoices)
    .where(eq(invoices.userId, userId));

  let totalAmount = 0;
  for (const inv of allInvoices) {
    totalAmount += parseFloat(inv.totalAmount);
  }

  return {
    total: allInvoices.length,
    issued: allInvoices.filter(i => i.status === "issued").length,
    draft: allInvoices.filter(i => i.status === "draft").length,
    cancelled: allInvoices.filter(i => i.status === "cancelled").length,
    totalAmount: totalAmount.toFixed(2),
  };
}


export async function generateInvoicePDF(invoiceId: number, userId: number): Promise<Buffer> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const invoice = await getInvoiceById(invoiceId, userId);
  if (!invoice) throw new Error("Invoice not found");

  const items = await getInvoiceItems(invoiceId);
  const config = await getOrCreateInvoiceConfiguration(userId);

  // Criar HTML para o PDF
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #333; padding-bottom: 20px; }
        .company-info { margin-bottom: 20px; }
        .invoice-info { display: flex; justify-content: space-between; margin-bottom: 20px; }
        .customer-info { margin-bottom: 20px; padding: 10px; border: 1px solid #ccc; }
        table { width: 100%; border-collapse: collapse; margin: 20px 0; }
        th, td { padding: 10px; text-align: left; border-bottom: 1px solid #ddd; }
        th { background-color: #f0f0f0; font-weight: bold; }
        .total-row { font-weight: bold; background-color: #f9f9f9; }
        .footer { margin-top: 30px; text-align: center; font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>NOTA FISCAL</h1>
        <p>Número: ${invoice.invoiceNumber}</p>
      </div>

      <div class="company-info">
        <h3>${config.companyName}</h3>
        <p>CNPJ: ${config.companyTaxId}</p>
        <p>${config.companyAddress}</p>
        <p>${config.companyCity} - ${config.companyState} - ${config.companyZipCode}</p>
        ${config.companyPhone ? `<p>Telefone: ${config.companyPhone}</p>` : ''}
        ${config.companyEmail ? `<p>Email: ${config.companyEmail}</p>` : ''}
      </div>

      <div class="invoice-info">
        <div>
          <strong>Data de Emissão:</strong> ${new Date(invoice.issueDate).toLocaleDateString('pt-BR')}
        </div>
        <div>
          <strong>Série:</strong> ${invoice.seriesNumber}
        </div>
      </div>

      <div class="customer-info">
        <h4>CLIENTE</h4>
        <p><strong>ID:</strong> ${invoice.customerId}</p>
      </div>

      <table>
        <thead>
          <tr>
            <th>Descrição</th>
            <th style="text-align: right;">Quantidade</th>
            <th style="text-align: right;">Preço Unitário</th>
            <th style="text-align: right;">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          ${items.map(item => `
            <tr>
              <td>${item.description}</td>
              <td style="text-align: right;">${parseFloat(item.quantity).toFixed(2)}</td>
              <td style="text-align: right;">R$ ${parseFloat(item.unitPrice).toFixed(2)}</td>
              <td style="text-align: right;">R$ ${parseFloat(item.subtotal).toFixed(2)}</td>
            </tr>
          `).join('')}
          <tr class="total-row">
            <td colspan="3" style="text-align: right;">TOTAL:</td>
            <td style="text-align: right;">R$ ${parseFloat(invoice.totalAmount).toFixed(2)}</td>
          </tr>
        </tbody>
      </table>

      ${invoice.notes ? `
        <div>
          <strong>Observações:</strong>
          <p>${invoice.notes}</p>
        </div>
      ` : ''}

      <div class="footer">
        <p>Documento gerado automaticamente pelo sistema de gestão comercial</p>
        <p>Data de geração: ${new Date().toLocaleString('pt-BR')}</p>
      </div>
    </body>
    </html>
  `;

  // Retornar HTML como buffer (em produção, usar biblioteca como puppeteer ou weasyprint)
  return Buffer.from(html);
}
