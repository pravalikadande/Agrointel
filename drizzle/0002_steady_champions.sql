CREATE TABLE `passwordResetTokens` (
    `id` int AUTO_INCREMENT NOT NULL,
    `userId` int NOT NULL,
    `tokenHash` varchar(64) NOT NULL,
    `expiresAt` timestamp NOT NULL,
    `usedAt` timestamp,
    `createdAt` timestamp NOT NULL DEFAULT (now()),
    CONSTRAINT `passwordResetTokens_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `passwordResetTokens_tokenHash_idx`
ON `passwordResetTokens` (`tokenHash`);
--> statement-breakpoint
CREATE INDEX `passwordResetTokens_userId_idx`
ON `passwordResetTokens` (`userId`);