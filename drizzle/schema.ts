import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, decimal, boolean, json } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Customers table - Base cadastral de clientes
 */
export const customers = mysqlTable("customers", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 320 }),
  phone: varchar("phone", { length: 20 }),
  address: text("address"),
  city: varchar("city", { length: 100 }),
  state: varchar("state", { length: 2 }),
  zipCode: varchar("zipCode", { length: 20 }),
  taxId: varchar("taxId", { length: 20 }), // CPF/CNPJ
  notes: text("notes"),
  status: mysqlEnum("status", ["active", "inactive"]).default("active").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Customer = typeof customers.$inferSelect;
export type InsertCustomer = typeof customers.$inferInsert;

/**
 * Products table - Cadastro de produtos
 */
export const products = mysqlTable("products", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  sku: varchar("sku", { length: 100 }).notNull().unique(),
  category: varchar("category", { length: 100 }),
  unitPrice: decimal("unitPrice", { precision: 10, scale: 2 }).notNull(),
  minimumStock: int("minimumStock").notNull(),
  status: mysqlEnum("status", ["active", "inactive"]).default("active").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Product = typeof products.$inferSelect;
export type InsertProduct = typeof products.$inferInsert;

/**
 * Stock table - Controle de estoque
 */
export const stock = mysqlTable("stock", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  productId: int("productId").notNull(),
  quantity: int("quantity").notNull(),
  lastUpdated: timestamp("lastUpdated").defaultNow().onUpdateNow().notNull(),
});

export type Stock = typeof stock.$inferSelect;
export type InsertStock = typeof stock.$inferInsert;

/**
 * Stock movements table - Registro de entrada e saída de mercadorias
 */
export const stockMovements = mysqlTable("stockMovements", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  productId: int("productId").notNull(),
  type: mysqlEnum("type", ["entry", "exit"]).notNull(), // entrada ou saída
  quantity: int("quantity").notNull(),
  reason: varchar("reason", { length: 100 }), // compra, venda, ajuste, etc
  relatedId: int("relatedId"), // ID da venda ou compra relacionada
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type StockMovement = typeof stockMovements.$inferSelect;
export type InsertStockMovement = typeof stockMovements.$inferInsert;

/**
 * Sales table - Registro de vendas
 */
export const sales = mysqlTable("sales", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  customerId: int("customerId").notNull(),
  saleNumber: varchar("saleNumber", { length: 50 }).notNull().unique(),
  totalAmount: decimal("totalAmount", { precision: 12, scale: 2 }).notNull(),
  discount: decimal("discount", { precision: 10, scale: 2 }).notNull(),
  finalAmount: decimal("finalAmount", { precision: 12, scale: 2 }).notNull(),
  paymentMethod: varchar("paymentMethod", { length: 50 }),
  status: mysqlEnum("status", ["pending", "completed", "cancelled"]).default("pending").notNull(),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Sale = typeof sales.$inferSelect;
export type InsertSale = typeof sales.$inferInsert;

/**
 * Sale items table - Itens de cada venda
 */
export const saleItems = mysqlTable("saleItems", {
  id: int("id").autoincrement().primaryKey(),
  saleId: int("saleId").notNull(),
  productId: int("productId").notNull(),
  quantity: int("quantity").notNull(),
  unitPrice: decimal("unitPrice", { precision: 10, scale: 2 }).notNull(),
  subtotal: decimal("subtotal", { precision: 12, scale: 2 }).notNull(),
});

export type SaleItem = typeof saleItems.$inferSelect;
export type InsertSaleItem = typeof saleItems.$inferInsert;

/**
 * Recurring purchases table - Compras recorrentes
 */
export const recurringPurchases = mysqlTable("recurringPurchases", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  customerId: int("customerId").notNull(),
  productId: int("productId").notNull(),
  quantity: int("quantity").notNull(),
  frequency: mysqlEnum("frequency", ["daily", "weekly", "biweekly", "monthly", "quarterly", "yearly"]).notNull(),
  nextExecutionDate: timestamp("nextExecutionDate").notNull(),
  lastExecutionDate: timestamp("lastExecutionDate"),
  status: mysqlEnum("status", ["active", "paused", "cancelled"]).default("active").notNull(),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type RecurringPurchase = typeof recurringPurchases.$inferSelect;
export type InsertRecurringPurchase = typeof recurringPurchases.$inferInsert;

/**
 * Purchase orders table - Pedidos de compra
 */
export const purchaseOrders = mysqlTable("purchaseOrders", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  customerId: int("customerId").notNull(),
  recurringPurchaseId: int("recurringPurchaseId"),
  orderNumber: varchar("orderNumber", { length: 50 }).notNull().unique(),
  totalAmount: decimal("totalAmount", { precision: 12, scale: 2 }).notNull(),
  status: mysqlEnum("status", ["pending", "confirmed", "received", "cancelled"]).default("pending").notNull(),
  expectedDeliveryDate: timestamp("expectedDeliveryDate"),
  actualDeliveryDate: timestamp("actualDeliveryDate"),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type PurchaseOrder = typeof purchaseOrders.$inferSelect;
export type InsertPurchaseOrder = typeof purchaseOrders.$inferInsert;

/**
 * Purchase order items table - Itens de cada pedido de compra
 */
export const purchaseOrderItems = mysqlTable("purchaseOrderItems", {
  id: int("id").autoincrement().primaryKey(),
  purchaseOrderId: int("purchaseOrderId").notNull(),
  productId: int("productId").notNull(),
  quantity: int("quantity").notNull(),
  unitPrice: decimal("unitPrice", { precision: 10, scale: 2 }).notNull(),
  subtotal: decimal("subtotal", { precision: 12, scale: 2 }).notNull(),
});

export type PurchaseOrderItem = typeof purchaseOrderItems.$inferSelect;
export type InsertPurchaseOrderItem = typeof purchaseOrderItems.$inferInsert;

/**
 * Stock alerts table - Alertas de estoque baixo
 */
export const stockAlerts = mysqlTable("stockAlerts", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  productId: int("productId").notNull(),
  currentStock: int("currentStock").notNull(),
  minimumStock: int("minimumStock").notNull(),
  alertType: mysqlEnum("alertType", ["low_stock", "critical_stock"]).notNull(),
  status: mysqlEnum("status", ["active", "resolved", "dismissed"]).default("active").notNull(),
  resolvedAt: timestamp("resolvedAt"),
  dismissedAt: timestamp("dismissedAt"),
  notificationSent: boolean("notificationSent").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type StockAlert = typeof stockAlerts.$inferSelect;
export type InsertStockAlert = typeof stockAlerts.$inferInsert;


/**
 * User Roles - Define papéis disponíveis no sistema
 */
export const userRoles = mysqlTable("userRoles", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  role: mysqlEnum("role", ["admin", "manager", "seller", "warehouse"]).notNull(),
  assignedAt: timestamp("assignedAt").defaultNow().notNull(),
  assignedBy: int("assignedBy"), // ID do usuário que atribuiu o papel
});

export type UserRole = typeof userRoles.$inferSelect;
export type InsertUserRole = typeof userRoles.$inferInsert;

/**
 * Permissions - Define permissões granulares
 */
export const permissions = mysqlTable("permissions", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull().unique(),
  description: text("description"),
  module: varchar("module", { length: 50 }).notNull(), // customers, products, sales, stock, etc
  action: varchar("action", { length: 50 }).notNull(), // create, read, update, delete
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Permission = typeof permissions.$inferSelect;
export type InsertPermission = typeof permissions.$inferInsert;

/**
 * Role Permissions - Mapeia papéis para permissões
 */
export const rolePermissions = mysqlTable("rolePermissions", {
  id: int("id").autoincrement().primaryKey(),
  role: mysqlEnum("role", ["admin", "manager", "seller", "warehouse"]).notNull(),
  permissionId: int("permissionId").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type RolePermission = typeof rolePermissions.$inferSelect;
export type InsertRolePermission = typeof rolePermissions.$inferInsert;

/**
 * Audit Log - Rastreia todas as operações importantes
 */
export const auditLog = mysqlTable("auditLog", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  action: varchar("action", { length: 100 }).notNull(), // create_customer, update_product, delete_sale, etc
  module: varchar("module", { length: 50 }).notNull(), // customers, products, sales, stock, etc
  entityId: int("entityId"), // ID da entidade afetada (customer ID, product ID, etc)
  entityType: varchar("entityType", { length: 50 }), // customer, product, sale, etc
  changes: text("changes"), // JSON com as mudanças realizadas
  ipAddress: varchar("ipAddress", { length: 45 }),
  userAgent: text("userAgent"),
  status: mysqlEnum("status", ["success", "failed"]).default("success").notNull(),
  errorMessage: text("errorMessage"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AuditLog = typeof auditLog.$inferSelect;
export type InsertAuditLog = typeof auditLog.$inferInsert;

/**
 * Team Members - Gestão de membros da equipe
 */
export const teamMembers = mysqlTable("teamMembers", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  ownerUserId: int("ownerUserId").notNull(), // ID do proprietário/admin que criou
  status: mysqlEnum("status", ["active", "inactive", "suspended"]).default("active").notNull(),
  department: varchar("department", { length: 100 }),
  joinedAt: timestamp("joinedAt").defaultNow().notNull(),
  lastActive: timestamp("lastActive"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type TeamMember = typeof teamMembers.$inferSelect;
export type InsertTeamMember = typeof teamMembers.$inferInsert;


/**
 * Alert Configurations - Configuração de alertas customizáveis
 */
export const alertConfigurations = mysqlTable("alertConfigurations", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  eventType: mysqlEnum("eventType", [
    "low_stock",
    "high_sales",
    "new_customer",
    "payment_received",
    "order_shipped",
    "custom"
  ]).notNull(),
  enabled: boolean("enabled").default(true).notNull(),
  notificationChannels: varchar("notificationChannels", { length: 500 }).notNull(), // JSON array: ["email", "sms", "whatsapp"]
  recipients: varchar("recipients", { length: 500 }).notNull(), // JSON array of emails/phone numbers
  threshold: varchar("threshold", { length: 255 }), // Para eventos com limiar (ex: estoque < 10)
  scheduleTime: varchar("scheduleTime", { length: 5 }), // HH:MM para agendamento
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type AlertConfiguration = typeof alertConfigurations.$inferSelect;
export type InsertAlertConfiguration = typeof alertConfigurations.$inferInsert;

/**
 * Notifications - Histórico de notificações enviadas
 */
export const notifications = mysqlTable("notifications", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  alertConfigId: int("alertConfigId"),
  eventType: varchar("eventType", { length: 100 }).notNull(),
  channel: mysqlEnum("channel", ["email", "sms", "whatsapp", "in_app"]).notNull(),
  recipient: varchar("recipient", { length: 320 }).notNull(),
  subject: varchar("subject", { length: 500 }),
  message: text("message").notNull(),
  status: mysqlEnum("status", ["pending", "sent", "failed", "delivered"]).default("pending").notNull(),
  sentAt: timestamp("sentAt"),
  failureReason: text("failureReason"),
  metadata: varchar("metadata", { length: 1000 }), // JSON com dados adicionais
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;

/**
 * Notification Preferences - Preferências de notificação do usuário
 */
export const notificationPreferences = mysqlTable("notificationPreferences", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  emailNotifications: boolean("emailNotifications").default(true).notNull(),
  smsNotifications: boolean("smsNotifications").default(false).notNull(),
  whatsappNotifications: boolean("whatsappNotifications").default(false).notNull(),
  inAppNotifications: boolean("inAppNotifications").default(true).notNull(),
  emailAddress: varchar("emailAddress", { length: 320 }),
  phoneNumber: varchar("phoneNumber", { length: 20 }),
  whatsappNumber: varchar("whatsappNumber", { length: 20 }),
  quietHours: varchar("quietHours", { length: 100 }), // JSON: { start: "22:00", end: "08:00" }
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type NotificationPreference = typeof notificationPreferences.$inferSelect;
export type InsertNotificationPreference = typeof notificationPreferences.$inferInsert;


/**
 * Invoice (Nota Fiscal) - Emissão de notas fiscais eletrônicas
 */
export const invoices = mysqlTable("invoices", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  saleId: int("saleId"),
  customerId: int("customerId").notNull(),
  invoiceNumber: varchar("invoiceNumber", { length: 50 }).notNull().unique(),
  seriesNumber: varchar("seriesNumber", { length: 20 }).notNull(),
  issueDate: timestamp("issueDate").notNull(),
  dueDate: timestamp("dueDate"),
  status: mysqlEnum("status", ["draft", "issued", "cancelled", "replaced"]).default("draft").notNull(),
  totalAmount: decimal("totalAmount", { precision: 12, scale: 2 }).notNull(),
  taxAmount: decimal("taxAmount", { precision: 12, scale: 2 }).default("0"),
  discountAmount: decimal("discountAmount", { precision: 12, scale: 2 }).default("0"),
  notes: text("notes"),
  nfeKey: varchar("nfeKey", { length: 50 }), // Chave de acesso da NFe
  nfeProtocol: varchar("nfeProtocol", { length: 50 }), // Protocolo de autorização
  pdfUrl: varchar("pdfUrl", { length: 500 }), // URL do PDF armazenado
  xmlUrl: varchar("xmlUrl", { length: 500 }), // URL do XML armazenado
  metadata: text("metadata"), // JSON com dados adicionais
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Invoice = typeof invoices.$inferSelect;
export type InsertInvoice = typeof invoices.$inferInsert;

/**
 * Invoice Items - Itens de cada nota fiscal
 */
export const invoiceItems = mysqlTable("invoiceItems", {
  id: int("id").autoincrement().primaryKey(),
  invoiceId: int("invoiceId").notNull(),
  productId: int("productId").notNull(),
  description: varchar("description", { length: 500 }).notNull(),
  quantity: decimal("quantity", { precision: 12, scale: 2 }).notNull(),
  unitPrice: decimal("unitPrice", { precision: 12, scale: 2 }).notNull(),
  subtotal: decimal("subtotal", { precision: 12, scale: 2 }).notNull(),
  taxRate: decimal("taxRate", { precision: 5, scale: 2 }).default("0"), // Percentual de imposto
  taxAmount: decimal("taxAmount", { precision: 12, scale: 2 }).default("0"),
  ncm: varchar("ncm", { length: 20 }), // Nomenclatura Comum do Mercosul
  cfop: varchar("cfop", { length: 10 }), // Código Fiscal de Operações
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type InvoiceItem = typeof invoiceItems.$inferSelect;
export type InsertInvoiceItem = typeof invoiceItems.$inferInsert;

/**
 * Invoice Configuration - Configuração de emissão de notas fiscais
 */
export const invoiceConfigurations = mysqlTable("invoiceConfigurations", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  companyName: varchar("companyName", { length: 255 }).notNull(),
  companyTaxId: varchar("companyTaxId", { length: 20 }).notNull(), // CNPJ
  companyAddress: text("companyAddress").notNull(),
  companyCity: varchar("companyCity", { length: 100 }).notNull(),
  companyState: varchar("companyState", { length: 2 }).notNull(),
  companyZipCode: varchar("companyZipCode", { length: 20 }).notNull(),
  companyPhone: varchar("companyPhone", { length: 20 }),
  companyEmail: varchar("companyEmail", { length: 320 }),
  nfeEnvironment: mysqlEnum("nfeEnvironment", ["production", "testing"]).default("testing").notNull(),
  nfeCertificate: text("nfeCertificate"), // Certificado digital em base64
  nfeCertificatePassword: varchar("nfeCertificatePassword", { length: 255 }), // Senha do certificado
  nextInvoiceNumber: int("nextInvoiceNumber").default(1).notNull(),
  seriesNumber: varchar("seriesNumber", { length: 20 }).default("1").notNull(),
  autoIssueInvoices: boolean("autoIssueInvoices").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type InvoiceConfiguration = typeof invoiceConfigurations.$inferSelect;
export type InsertInvoiceConfiguration = typeof invoiceConfigurations.$inferInsert;
