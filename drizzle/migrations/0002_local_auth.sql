-- Local email/password authentication. Existing users remain valid; passwordHash
-- is NULL for accounts created by the former external OAuth provider.
ALTER TABLE `users` ADD COLUMN `passwordHash` varchar(255) NULL;
CREATE UNIQUE INDEX `users_email_unique` ON `users` (`email`);
