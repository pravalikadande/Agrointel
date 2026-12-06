CREATE TABLE `aiAssessments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`claimId` int NOT NULL,
	`damageClass` varchar(120) NOT NULL,
	`severity` enum('healthy','mild','moderate','severe','inconclusive') NOT NULL,
	`confidence` decimal(5,4) NOT NULL,
	`possibleCause` varchar(120),
	`explanation` text NOT NULL,
	`modelVersion` varchar(120),
	`assessedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `aiAssessments_id` PRIMARY KEY(`id`),
	CONSTRAINT `aiAssessments_claimId_unique` UNIQUE(`claimId`)
);
--> statement-breakpoint
CREATE TABLE `claimDecisions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`claimId` int NOT NULL,
	`officerUserId` int NOT NULL,
	`action` enum('request_clarification','approve_inspection','verify','reject','forward_compensation','compensation_processed') NOT NULL,
	`rationale` text NOT NULL,
	`inspectionDate` timestamp,
	`approvedAreaHectares` decimal(9,2),
	`approvedSeverity` enum('mild','moderate','severe'),
	`policyRatePerHectare` decimal(12,2),
	`recommendedCompensation` decimal(14,2),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `claimDecisions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `claimEvidence` (
	`id` int AUTO_INCREMENT NOT NULL,
	`claimId` int NOT NULL,
	`uploaderUserId` int NOT NULL,
	`fileKey` varchar(512) NOT NULL,
	`fileUrl` varchar(1024) NOT NULL,
	`filename` varchar(255) NOT NULL,
	`mimeType` varchar(120) NOT NULL,
	`sizeBytes` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `claimEvidence_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `claims` (
	`id` int AUTO_INCREMENT NOT NULL,
	`claimNumber` varchar(32) NOT NULL,
	`farmerUserId` int NOT NULL,
	`farmId` int NOT NULL,
	`assignedOfficerUserId` int,
	`cropType` varchar(120) NOT NULL,
	`growthStage` varchar(120) NOT NULL,
	`incidentType` enum('flood','cyclone','heavy_rain','drought','hailstorm','storm','landslide','extreme_heat','other') NOT NULL,
	`incidentDate` timestamp NOT NULL,
	`affectedAreaHectares` decimal(9,2) NOT NULL,
	`description` text NOT NULL,
	`weatherContext` json,
	`status` enum('draft','submitted','under_review','clarification_needed','approved_for_inspection','verified','rejected','forwarded_for_compensation','compensation_processed') NOT NULL DEFAULT 'draft',
	`statusUpdatedAt` timestamp NOT NULL DEFAULT (now()),
	`submittedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `claims_id` PRIMARY KEY(`id`),
	CONSTRAINT `claims_claimNumber_unique` UNIQUE(`claimNumber`)
);
--> statement-breakpoint
CREATE TABLE `farms` (
	`id` int AUTO_INCREMENT NOT NULL,
	`ownerUserId` int NOT NULL,
	`label` varchar(120) NOT NULL,
	`surveyNumber` varchar(120) NOT NULL,
	`landAreaHectares` decimal(9,2) NOT NULL,
	`primaryCrop` varchar(120) NOT NULL,
	`latitude` decimal(10,7),
	`longitude` decimal(10,7),
	`locationLabel` varchar(240),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `farms_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`claimId` int,
	`kind` varchar(80) NOT NULL,
	`title` varchar(240) NOT NULL,
	`message` text NOT NULL,
	`read` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `notifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `userProfiles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`preferredLanguage` varchar(12) NOT NULL DEFAULT 'en',
	`mobileNumber` varchar(32),
	`state` varchar(120),
	`district` varchar(120),
	`taluk` varchar(120),
	`village` varchar(120),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `userProfiles_id` PRIMARY KEY(`id`),
	CONSTRAINT `userProfiles_userId_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
ALTER TABLE `users` MODIFY COLUMN `role` enum('user','farmer','officer','admin') NOT NULL DEFAULT 'user';--> statement-breakpoint
CREATE INDEX `aiAssessments_claimId_idx` ON `aiAssessments` (`claimId`);--> statement-breakpoint
CREATE INDEX `claimDecisions_claimId_idx` ON `claimDecisions` (`claimId`);--> statement-breakpoint
CREATE INDEX `claimDecisions_officerUserId_idx` ON `claimDecisions` (`officerUserId`);--> statement-breakpoint
CREATE INDEX `claimEvidence_claimId_idx` ON `claimEvidence` (`claimId`);--> statement-breakpoint
CREATE INDEX `claims_farmerUserId_idx` ON `claims` (`farmerUserId`);--> statement-breakpoint
CREATE INDEX `claims_farmId_idx` ON `claims` (`farmId`);--> statement-breakpoint
CREATE INDEX `claims_status_idx` ON `claims` (`status`);--> statement-breakpoint
CREATE INDEX `claims_assignedOfficer_idx` ON `claims` (`assignedOfficerUserId`);--> statement-breakpoint
CREATE INDEX `farms_ownerUserId_idx` ON `farms` (`ownerUserId`);--> statement-breakpoint
CREATE INDEX `farms_surveyNumber_idx` ON `farms` (`surveyNumber`);--> statement-breakpoint
CREATE INDEX `notifications_userId_idx` ON `notifications` (`userId`);--> statement-breakpoint
CREATE INDEX `notifications_claimId_idx` ON `notifications` (`claimId`);--> statement-breakpoint
CREATE INDEX `userProfiles_userId_idx` ON `userProfiles` (`userId`);