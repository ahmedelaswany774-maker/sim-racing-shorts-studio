CREATE TABLE `aiGenerations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`videoId` int NOT NULL,
	`type` enum('hook','script') NOT NULL,
	`content` text NOT NULL,
	`prompt` text,
	`model` varchar(120) NOT NULL DEFAULT 'gpt-5-mini',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `aiGenerations_id` PRIMARY KEY(`id`)
);
