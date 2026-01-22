import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";
import { TRPCError } from "@trpc/server";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // ==================== CUSTOMERS ====================
  customers: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return await db.getCustomers(ctx.user.id);
    }),

    create: protectedProcedure
      .input(z.object({
        name: z.string().min(1),
        email: z.string().email().optional(),
        phone: z.string().optional(),
        address: z.string().optional(),
        city: z.string().optional(),
        state: z.string().optional(),
        zipCode: z.string().optional(),
        taxId: z.string().optional(),
        notes: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        return await db.createCustomer({
          userId: ctx.user.id,
          ...input,
        });
      }),

    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ ctx, input }) => {
        const customer = await db.getCustomerById(input.id, ctx.user.id);
        if (!customer) throw new TRPCError({ code: "NOT_FOUND" });
        return customer;
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().optional(),
        email: z.string().email().optional(),
        phone: z.string().optional(),
        address: z.string().optional(),
        city: z.string().optional(),
        state: z.string().optional(),
        zipCode: z.string().optional(),
        taxId: z.string().optional(),
        notes: z.string().optional(),
        status: z.enum(["active", "inactive"]).optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const { id, ...data } = input;
        const customer = await db.getCustomerById(id, ctx.user.id);
        if (!customer) throw new TRPCError({ code: "NOT_FOUND" });
        return await db.updateCustomer(id, ctx.user.id, data);
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const customer = await db.getCustomerById(input.id, ctx.user.id);
        if (!customer) throw new TRPCError({ code: "NOT_FOUND" });
        return await db.deleteCustomer(input.id, ctx.user.id);
      }),
  }),

  // ==================== PRODUCTS ====================
  products: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return await db.getProducts(ctx.user.id);
    }),

    create: protectedProcedure
      .input(z.object({
        name: z.string().min(1),
        description: z.string().optional(),
        sku: z.string().min(1),
        category: z.string().optional(),
        unitPrice: z.string().min(1),
        minimumStock: z.number().int().min(0),
      }))
      .mutation(async ({ ctx, input }) => {
        return await db.createProduct({
          userId: ctx.user.id,
          ...input,
        });
      }),

    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ ctx, input }) => {
        const product = await db.getProductById(input.id, ctx.user.id);
        if (!product) throw new TRPCError({ code: "NOT_FOUND" });
        return product;
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().optional(),
        description: z.string().optional(),
        sku: z.string().optional(),
        category: z.string().optional(),
        unitPrice: z.string().optional(),
        minimumStock: z.number().int().optional(),
        status: z.enum(["active", "inactive"]).optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const { id, ...data } = input;
        const product = await db.getProductById(id, ctx.user.id);
        if (!product) throw new TRPCError({ code: "NOT_FOUND" });
        return await db.updateProduct(id, ctx.user.id, data);
      }),

    updateMinimumStock: protectedProcedure
      .input(z.object({
        id: z.number(),
        minimumStock: z.number().int().min(0),
      }))
      .mutation(async ({ ctx, input }) => {
        const product = await db.getProductById(input.id, ctx.user.id);
        if (!product) throw new TRPCError({ code: "NOT_FOUND" });
        
        await db.updateProduct(input.id, ctx.user.id, {
          minimumStock: input.minimumStock,
        });
        
        return { success: true, minimumStock: input.minimumStock };
      }),

    suggestMinimumStock: protectedProcedure
      .input(z.object({
        productId: z.number(),
      }))
      .query(async ({ ctx, input }) => {
        const analysis = await db.analyzeSalesHistory(ctx.user.id, input.productId, 6);
        if (!analysis) throw new TRPCError({ code: "NOT_FOUND" });
        return analysis;
      }),

    getSuggestions: protectedProcedure.query(async ({ ctx }) => {
      return await db.getMinimumStockSuggestions(ctx.user.id);
    }),

    applySuggestion: protectedProcedure
      .input(z.object({
        productId: z.number(),
      }))
      .mutation(async ({ ctx, input }) => {
        const analysis = await db.analyzeSalesHistory(ctx.user.id, input.productId, 6);
        if (!analysis) throw new TRPCError({ code: "NOT_FOUND" });

        await db.updateProduct(input.productId, ctx.user.id, {
          minimumStock: analysis.recommendedMinimumStock,
        });

        return { success: true, appliedMinimumStock: analysis.recommendedMinimumStock };
      }),
  }),

  // ==================== STOCK ====================
  stock: router({
    getByProduct: protectedProcedure
      .input(z.object({ productId: z.number() }))
      .query(async ({ ctx, input }) => {
        const stockRecord = await db.getStockByProduct(input.productId, ctx.user.id);
        return stockRecord || { quantity: 0 };
      }),

    movements: protectedProcedure
      .input(z.object({ productId: z.number().optional() }))
      .query(async ({ ctx, input }) => {
        return await db.getStockMovements(ctx.user.id, input.productId);
      }),

    addEntry: protectedProcedure
      .input(z.object({
        productId: z.number(),
        quantity: z.number().int().min(1),
        reason: z.string(),
        notes: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const product = await db.getProductById(input.productId, ctx.user.id);
        if (!product) throw new TRPCError({ code: "NOT_FOUND" });

        const stockRecord = await db.getOrCreateStock(ctx.user.id, input.productId);
        const newQuantity = stockRecord.quantity + input.quantity;

        await db.updateStockQuantity(ctx.user.id, input.productId, newQuantity);
        await db.createStockMovement({
          userId: ctx.user.id,
          productId: input.productId,
          type: "entry",
          quantity: input.quantity,
          reason: input.reason,
          notes: input.notes,
        });

        return { success: true, newQuantity };
      }),

    addExit: protectedProcedure
      .input(z.object({
        productId: z.number(),
        quantity: z.number().int().min(1),
        reason: z.string(),
        relatedId: z.number().optional(),
        notes: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const product = await db.getProductById(input.productId, ctx.user.id);
        if (!product) throw new TRPCError({ code: "NOT_FOUND" });

        const stockRecord = await db.getStockByProduct(input.productId, ctx.user.id);
        if (!stockRecord || stockRecord.quantity < input.quantity) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Insufficient stock" });
        }

        const newQuantity = stockRecord.quantity - input.quantity;
        await db.updateStockQuantity(ctx.user.id, input.productId, newQuantity);
        await db.createStockMovement({
          userId: ctx.user.id,
          productId: input.productId,
          type: "exit",
          quantity: input.quantity,
          reason: input.reason,
          relatedId: input.relatedId,
          notes: input.notes,
        });

        return { success: true, newQuantity };
      }),
  }),

  // ==================== SALES ====================
  sales: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return await db.getSales(ctx.user.id);
    }),

    create: protectedProcedure
      .input(z.object({
        customerId: z.number(),
        items: z.array(z.object({
          productId: z.number(),
          quantity: z.number().int().min(1),
          unitPrice: z.string(),
        })),
        discount: z.string().optional(),
        paymentMethod: z.string().optional(),
        notes: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const customer = await db.getCustomerById(input.customerId, ctx.user.id);
        if (!customer) throw new TRPCError({ code: "NOT_FOUND", message: "Customer not found" });

        let totalAmount = 0;
        for (const item of input.items) {
          const product = await db.getProductById(item.productId, ctx.user.id);
          if (!product) throw new TRPCError({ code: "NOT_FOUND", message: `Product ${item.productId} not found` });

          const subtotal = parseFloat(item.unitPrice) * item.quantity;
          totalAmount += subtotal;
        }

        const discount = parseFloat(input.discount || "0");
        const finalAmount = totalAmount - discount;

        const saleNumber = `SALE-${Date.now()}`;
        const saleResult = await db.createSale({
          userId: ctx.user.id,
          customerId: input.customerId,
          saleNumber,
          totalAmount: totalAmount.toString(),
          discount: discount.toString(),
          finalAmount: finalAmount.toString(),
          paymentMethod: input.paymentMethod,
          notes: input.notes,
          status: "completed",
        });

        const saleId = (saleResult as any)[0]?.insertId || (saleResult as any).insertId;

        for (const item of input.items) {
          const subtotal = parseFloat(item.unitPrice) * item.quantity;
          await db.createSaleItem({
            saleId,
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            subtotal: subtotal.toString(),
          });

          await db.createStockMovement({
            userId: ctx.user.id,
            productId: item.productId,
            type: "exit",
            quantity: item.quantity,
            reason: "sale",
            relatedId: saleId,
          });
          const stockRecord = await db.getStockByProduct(item.productId, ctx.user.id);
          if (stockRecord) {
            const newQuantity = stockRecord.quantity - item.quantity;
            await db.updateStockQuantity(ctx.user.id, item.productId, newQuantity);
          }
        }

        return { success: true, saleId, saleNumber };
      }),

    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ ctx, input }) => {
        const sale = await db.getSaleById(input.id, ctx.user.id);
        if (!sale) throw new TRPCError({ code: "NOT_FOUND" });

        const items = await db.getSaleItems(input.id);
        return { ...sale, items };
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        status: z.enum(["pending", "completed", "cancelled"]).optional(),
        notes: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const { id, ...data } = input;
        const sale = await db.getSaleById(id, ctx.user.id);
        if (!sale) throw new TRPCError({ code: "NOT_FOUND" });
        return await db.updateSale(id, ctx.user.id, data);
      }),
  }),

  // ==================== RECURRING PURCHASES ====================
  recurringPurchases: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return await db.getRecurringPurchases(ctx.user.id);
    }),

    create: protectedProcedure
      .input(z.object({
        customerId: z.number(),
        productId: z.number(),
        quantity: z.number().int().min(1),
        frequency: z.enum(["daily", "weekly", "biweekly", "monthly", "quarterly", "yearly"]),
        notes: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const customer = await db.getCustomerById(input.customerId, ctx.user.id);
        if (!customer) throw new TRPCError({ code: "NOT_FOUND", message: "Customer not found" });

        const product = await db.getProductById(input.productId, ctx.user.id);
        if (!product) throw new TRPCError({ code: "NOT_FOUND", message: "Product not found" });

        const nextExecutionDate = new Date();
        nextExecutionDate.setDate(nextExecutionDate.getDate() + 1);

        return await db.createRecurringPurchase({
          userId: ctx.user.id,
          customerId: input.customerId,
          productId: input.productId,
          quantity: input.quantity,
          frequency: input.frequency,
          nextExecutionDate,
          notes: input.notes,
        });
      }),

    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ ctx, input }) => {
        const purchase = await db.getRecurringPurchaseById(input.id, ctx.user.id);
        if (!purchase) throw new TRPCError({ code: "NOT_FOUND" });
        return purchase;
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        quantity: z.number().int().optional(),
        frequency: z.enum(["daily", "weekly", "biweekly", "monthly", "quarterly", "yearly"]).optional(),
        status: z.enum(["active", "paused", "cancelled"]).optional(),
        notes: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const { id, ...data } = input;
        const purchase = await db.getRecurringPurchaseById(id, ctx.user.id);
        if (!purchase) throw new TRPCError({ code: "NOT_FOUND" });
        return await db.updateRecurringPurchase(id, ctx.user.id, data);
      }),
  }),

  // ==================== PURCHASE ORDERS ====================
  purchaseOrders: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return await db.getPurchaseOrders(ctx.user.id);
    }),

    create: protectedProcedure
      .input(z.object({
        customerId: z.number(),
        recurringPurchaseId: z.number().optional(),
        items: z.array(z.object({
          productId: z.number(),
          quantity: z.number().int().min(1),
          unitPrice: z.string(),
        })),
        expectedDeliveryDate: z.date().optional(),
        notes: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const customer = await db.getCustomerById(input.customerId, ctx.user.id);
        if (!customer) throw new TRPCError({ code: "NOT_FOUND", message: "Customer not found" });

        let totalAmount = 0;
        for (const item of input.items) {
          const product = await db.getProductById(item.productId, ctx.user.id);
          if (!product) throw new TRPCError({ code: "NOT_FOUND", message: `Product ${item.productId} not found` });

          const subtotal = parseFloat(item.unitPrice) * item.quantity;
          totalAmount += subtotal;
        }

        const orderNumber = `PO-${Date.now()}`;
        const orderResult = await db.createPurchaseOrder({
          userId: ctx.user.id,
          customerId: input.customerId,
          recurringPurchaseId: input.recurringPurchaseId,
          orderNumber,
          totalAmount: totalAmount.toString(),
          expectedDeliveryDate: input.expectedDeliveryDate,
          notes: input.notes,
        });

        const orderId = (orderResult as any)[0]?.insertId || (orderResult as any).insertId;

        for (const item of input.items) {
          const subtotal = parseFloat(item.unitPrice) * item.quantity;
          await db.createPurchaseOrderItem({
            purchaseOrderId: orderId,
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            subtotal: subtotal.toString(),
          });
        }

        return { success: true, orderId, orderNumber };
      }),

    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ ctx, input }) => {
        const order = await db.getPurchaseOrderById(input.id, ctx.user.id);
        if (!order) throw new TRPCError({ code: "NOT_FOUND" });

        const items = await db.getPurchaseOrderItems(input.id);
        return { ...order, items };
      }),

    receiveOrder: protectedProcedure
      .input(z.object({
        id: z.number(),
        actualDeliveryDate: z.date().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const order = await db.getPurchaseOrderById(input.id, ctx.user.id);
        if (!order) throw new TRPCError({ code: "NOT_FOUND" });

        const items = await db.getPurchaseOrderItems(input.id);
        for (const item of items) {
          await db.createStockMovement({
            userId: ctx.user.id,
            productId: item.productId,
            type: "entry",
            quantity: item.quantity,
            reason: "purchase",
            relatedId: input.id,
          });
          const stockRecord = await db.getOrCreateStock(ctx.user.id, item.productId);
          const newQuantity = stockRecord.quantity + item.quantity;
          await db.updateStockQuantity(ctx.user.id, item.productId, newQuantity);
        }

        await db.updatePurchaseOrder(input.id, ctx.user.id, {
          status: "received",
          actualDeliveryDate: input.actualDeliveryDate || new Date(),
        });

        return { success: true };
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        status: z.enum(["pending", "confirmed", "received", "cancelled"]).optional(),
        notes: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const { id, ...data } = input;
        const order = await db.getPurchaseOrderById(id, ctx.user.id);
        if (!order) throw new TRPCError({ code: "NOT_FOUND" });
        return await db.updatePurchaseOrder(id, ctx.user.id, data);
      }),
  }),

  // ==================== STOCK ALERTS ====================
  stockAlerts: router({
    list: protectedProcedure
      .input(z.object({
        status: z.enum(["active", "resolved", "dismissed"]).optional(),
      }).optional())
      .query(async ({ ctx, input }) => {
        return await db.getStockAlerts(ctx.user.id, input?.status);
      }),

    getActive: protectedProcedure.query(async ({ ctx }) => {
      return await db.getActiveStockAlerts(ctx.user.id);
    }),

    checkAndCreate: protectedProcedure.mutation(async ({ ctx }) => {
      const alerts = await db.checkAndCreateStockAlerts(ctx.user.id);
      
      // Send notification to owner if there are new alerts
      if (alerts.length > 0) {
        const { notifyOwner } = await import("./_core/notification");
        await notifyOwner({
          title: "Alerta de Estoque Baixo",
          content: `${alerts.length} produto(s) atingiu(ram) o nível mínimo de estoque: ${alerts.map(a => a.productName).join(", ")}`,
        });
      }
      
      return { success: true, alertsCreated: alerts.length, alerts };
    }),

    resolve: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        await db.resolveStockAlert(input.id, ctx.user.id);
        return { success: true };
      }),

    dismiss: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        await db.dismissStockAlert(input.id, ctx.user.id);
        return { success: true };
      }),

    stats: protectedProcedure.query(async ({ ctx }) => {
      return await db.getAlertStats(ctx.user.id);
    }),
  }),

  // ==================== RBAC & AUDIT ====================
  rbac: router({
    getTeamMembers: protectedProcedure.query(async ({ ctx }) => {
      return await db.getTeamMembers(ctx.user.id);
    }),

    addTeamMember: protectedProcedure
      .input(z.object({
        userId: z.number(),
        department: z.string().optional(),
        roles: z.array(z.enum(["admin", "manager", "seller", "warehouse"])).optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const member = await db.addTeamMember(input.userId, ctx.user.id, input.department);
        
        // Assign roles
        if (input.roles) {
          for (const role of input.roles) {
            await db.assignUserRole(input.userId, role, ctx.user.id);
          }
        }
        
        // Create audit log
        await db.createAuditLog(
          ctx.user.id,
          "add_team_member",
          "users",
          input.userId,
          "user",
          { department: input.department, roles: input.roles }
        );
        
        return member;
      }),

    removeTeamMember: protectedProcedure
      .input(z.object({ userId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        await db.removeTeamMember(input.userId, ctx.user.id);
        
        await db.createAuditLog(
          ctx.user.id,
          "remove_team_member",
          "users",
          input.userId,
          "user"
        );
        
        return { success: true };
      }),

    updateTeamMemberStatus: protectedProcedure
      .input(z.object({
        userId: z.number(),
        status: z.enum(["active", "inactive", "suspended"]),
      }))
      .mutation(async ({ ctx, input }) => {
        await db.updateTeamMemberStatus(input.userId, input.status);
        
        await db.createAuditLog(
          ctx.user.id,
          "update_team_member_status",
          "users",
          input.userId,
          "user",
          { status: input.status }
        );
        
        return { success: true };
      }),

    assignRole: protectedProcedure
      .input(z.object({
        userId: z.number(),
        role: z.enum(["admin", "manager", "seller", "warehouse"]),
      }))
      .mutation(async ({ ctx, input }) => {
        await db.assignUserRole(input.userId, input.role, ctx.user.id);
        
        await db.createAuditLog(
          ctx.user.id,
          "assign_role",
          "users",
          input.userId,
          "user",
          { role: input.role }
        );
        
        return { success: true };
      }),

    removeRole: protectedProcedure
      .input(z.object({
        userId: z.number(),
        role: z.enum(["admin", "manager", "seller", "warehouse"]),
      }))
      .mutation(async ({ ctx, input }) => {
        await db.removeUserRole(input.userId, input.role);
        
        await db.createAuditLog(
          ctx.user.id,
          "remove_role",
          "users",
          input.userId,
          "user",
          { role: input.role }
        );
        
        return { success: true };
      }),

    getUserRoles: protectedProcedure
      .input(z.object({ userId: z.number() }))
      .query(async ({ ctx, input }) => {
        return await db.getUserRoles(input.userId);
      }),
  }),

  audit: router({
    getLogs: protectedProcedure
      .input(z.object({
        limit: z.number().default(100),
        offset: z.number().default(0),
      }).optional())
      .query(async ({ ctx, input }) => {
        return await db.getAuditLogs(
          ctx.user.id,
          input?.limit || 100,
          input?.offset || 0
        );
      }),
  }),

  notifications: router({
    getAlertConfigurations: protectedProcedure.query(async ({ ctx }) => {
      return await db.getAlertConfigurations(ctx.user.id);
    }),

    createAlertConfiguration: protectedProcedure
      .input(z.object({
        name: z.string().min(1),
        eventType: z.enum(["low_stock", "high_sales", "new_customer", "payment_received", "order_shipped", "custom"]),
        enabled: z.boolean().default(true),
        notificationChannels: z.array(z.enum(["email", "sms", "whatsapp"])),
        recipients: z.array(z.string()),
        threshold: z.string().optional(),
        scheduleTime: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        return await db.createAlertConfiguration({
          userId: ctx.user.id,
          name: input.name,
          eventType: input.eventType,
          enabled: input.enabled,
          notificationChannels: JSON.stringify(input.notificationChannels),
          recipients: JSON.stringify(input.recipients),
          threshold: input.threshold,
          scheduleTime: input.scheduleTime,
        });
      }),

    deleteAlertConfiguration: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        await db.deleteAlertConfiguration(input.id, ctx.user.id);
        return { success: true };
      }),

    getNotifications: protectedProcedure
      .input(z.object({
        limit: z.number().default(50),
        offset: z.number().default(0),
      }).optional())
      .query(async ({ ctx, input }) => {
        return await db.getNotifications(ctx.user.id, input?.limit || 50, input?.offset || 0);
      }),

    getPreferences: protectedProcedure.query(async ({ ctx }) => {
      return await db.getOrCreateNotificationPreferences(ctx.user.id);
    }),

    updatePreferences: protectedProcedure
      .input(z.object({
        emailNotifications: z.boolean().optional(),
        smsNotifications: z.boolean().optional(),
        whatsappNotifications: z.boolean().optional(),
        inAppNotifications: z.boolean().optional(),
        emailAddress: z.string().email().optional(),
        phoneNumber: z.string().optional(),
        whatsappNumber: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        return await db.updateNotificationPreferences(ctx.user.id, input);
      }),

    getStats: protectedProcedure.query(async ({ ctx }) => {
      return await db.getNotificationStats(ctx.user.id);
    }),
  }),

  invoices: router({
    getConfiguration: protectedProcedure.query(async ({ ctx }) => {
      return await db.getOrCreateInvoiceConfiguration(ctx.user.id);
    }),

    updateConfiguration: protectedProcedure
      .input(z.object({
        companyName: z.string().optional(),
        companyTaxId: z.string().optional(),
        companyAddress: z.string().optional(),
        companyCity: z.string().optional(),
        companyState: z.string().optional(),
        companyZipCode: z.string().optional(),
        companyPhone: z.string().optional(),
        companyEmail: z.string().email().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        return await db.updateInvoiceConfiguration(ctx.user.id, input);
      }),

    list: protectedProcedure
      .input(z.object({
        limit: z.number().default(50),
        offset: z.number().default(0),
      }).optional())
      .query(async ({ ctx, input }) => {
        return await db.getInvoices(ctx.user.id, input?.limit || 50, input?.offset || 0);
      }),

    getByCustomer: protectedProcedure
      .input(z.object({ customerId: z.number() }))
      .query(async ({ ctx, input }) => {
        return await db.getInvoicesByCustomer(input.customerId, ctx.user.id);
      }),

    create: protectedProcedure
      .input(z.object({
        customerId: z.number(),
        saleId: z.number().optional(),
        dueDate: z.date().optional(),
        notes: z.string().optional(),
        items: z.array(z.object({
          productId: z.number(),
          description: z.string(),
          quantity: z.string(),
          unitPrice: z.string(),
          ncm: z.string().optional(),
          cfop: z.string().optional(),
        })),
      }))
      .mutation(async ({ ctx, input }) => {
        const config = await db.getOrCreateInvoiceConfiguration(ctx.user.id);
        const nextNumber = await db.getNextInvoiceNumber(ctx.user.id);
        const invoiceNumber = `${config.seriesNumber}${String(nextNumber).padStart(6, "0")}`;

        let totalAmount = 0;
        let totalTax = 0;

        for (const item of input.items) {
          const subtotal = parseFloat(item.unitPrice) * parseFloat(item.quantity);
          totalAmount += subtotal;
        }

        const invoice = await db.createInvoice({
          userId: ctx.user.id,
          customerId: input.customerId,
          saleId: input.saleId,
          invoiceNumber,
          seriesNumber: config.seriesNumber,
          issueDate: new Date(),
          dueDate: input.dueDate,
          status: "draft",
          totalAmount: totalAmount.toString(),
          taxAmount: totalTax.toString(),
          notes: input.notes,
        });

        for (const item of input.items) {
          const subtotal = parseFloat(item.unitPrice) * parseFloat(item.quantity);
          await db.createInvoiceItem({
            invoiceId: invoice.id,
            productId: item.productId,
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            subtotal: subtotal.toString(),
            ncm: item.ncm,
            cfop: item.cfop,
          });
        }

        await db.incrementInvoiceNumber(ctx.user.id);

        return invoice;
      }),

    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ ctx, input }) => {
        const invoice = await db.getInvoiceById(input.id, ctx.user.id);
        if (!invoice) throw new TRPCError({ code: "NOT_FOUND" });

        const items = await db.getInvoiceItems(input.id);
        return { ...invoice, items };
      }),

    updateStatus: protectedProcedure
      .input(z.object({
        id: z.number(),
        status: z.enum(["draft", "issued", "cancelled", "replaced"]),
        nfeKey: z.string().optional(),
        nfeProtocol: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        await db.updateInvoiceStatus(input.id, ctx.user.id, input.status, input.nfeKey, input.nfeProtocol);
        return { success: true };
      }),

    getStats: protectedProcedure.query(async ({ ctx }) => {
      return await db.getInvoiceStats(ctx.user.id);
    }),

    downloadPDF: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ ctx, input }) => {
        const invoice = await db.getInvoiceById(input.id, ctx.user.id);
        if (!invoice) throw new TRPCError({ code: "NOT_FOUND" });

        const pdfBuffer = await db.generateInvoicePDF(input.id, ctx.user.id);
        return {
          filename: `invoice-${invoice.invoiceNumber}.pdf`,
          buffer: pdfBuffer.toString('base64'),
        };
      }),
  }),
});

export type AppRouter = typeof appRouter;
