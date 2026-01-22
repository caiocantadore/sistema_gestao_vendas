CREATE TABLE `stockAlerts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`productId` int NOT NULL,
	`currentStock` int NOT NULL,
	`minimumStock` int NOT NULL,
	`alertType` enum('low_stock','critical_stock') NOT NULL,
	`status` enum('active','resolved','dismissed') NOT NULL DEFAULT 'active',
	`resolvedAt` timestamp,
	`dismissedAt` timestamp,
	`notificationSent` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `stockAlerts_id` PRIMARY KEY(`id`)
);
