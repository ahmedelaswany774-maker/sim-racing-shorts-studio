CREATE TABLE `hookTemplates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`title` varchar(160) NOT NULL,
	`content` text NOT NULL,
	`category` varchar(80) NOT NULL DEFAULT 'Race moment',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `hookTemplates_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `videoViews` (
	`id` int AUTO_INCREMENT NOT NULL,
	`videoId` int NOT NULL,
	`platform` enum('YouTube','Instagram','X') NOT NULL,
	`views` int NOT NULL DEFAULT 0,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `videoViews_id` PRIMARY KEY(`id`),
	CONSTRAINT `video_platform_unique` UNIQUE(`videoId`,`platform`)
);
--> statement-breakpoint
CREATE TABLE `videos` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`title` varchar(255) NOT NULL,
	`hook` text,
	`targetPlatform` enum('YouTube','Instagram','X') NOT NULL DEFAULT 'YouTube',
	`status` enum('فكرة','قيد الإنتاج','منشور') NOT NULL DEFAULT 'فكرة',
	`script` text,
	`description` text,
	`hashtags` text,
	`complianceNotes` text,
	`plannedPublishDate` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `videos_id` PRIMARY KEY(`id`)
);
