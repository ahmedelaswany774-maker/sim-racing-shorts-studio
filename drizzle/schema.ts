import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const videos = mysqlTable("videos", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  hook: text("hook"),
  targetPlatform: mysqlEnum("targetPlatform", ["YouTube", "Instagram", "X"]).default("YouTube").notNull(),
  status: mysqlEnum("status", ["فكرة", "قيد الإنتاج", "منشور"]).default("فكرة").notNull(),
  script: text("script"),
  description: text("description"),
  hashtags: text("hashtags"),
  complianceNotes: text("complianceNotes"),
  plannedPublishDate: timestamp("plannedPublishDate"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const videoViews = mysqlTable(
  "videoViews",
  {
    id: int("id").autoincrement().primaryKey(),
    videoId: int("videoId").notNull(),
    platform: mysqlEnum("platform", ["YouTube", "Instagram", "X"]).notNull(),
    views: int("views").default(0).notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => ({
    videoPlatformUnique: uniqueIndex("video_platform_unique").on(table.videoId, table.platform),
  }),
);

export const aiGenerations = mysqlTable("aiGenerations", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  videoId: int("videoId").notNull(),
  type: mysqlEnum("type", ["hook", "script"]).notNull(),
  content: text("content").notNull(),
  prompt: text("prompt"),
  model: varchar("model", { length: 120 }).default("gpt-5-mini").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const hookTemplates = mysqlTable("hookTemplates", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  title: varchar("title", { length: 160 }).notNull(),
  content: text("content").notNull(),
  category: varchar("category", { length: 80 }).default("Race moment").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type Video = typeof videos.$inferSelect;
export type InsertVideo = typeof videos.$inferInsert;
export type VideoView = typeof videoViews.$inferSelect;
export type HookTemplate = typeof hookTemplates.$inferSelect;
export type AiGeneration = typeof aiGenerations.$inferSelect;
