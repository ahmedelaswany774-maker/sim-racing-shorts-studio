import { and, desc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  aiGenerations,
  hookTemplates,
  InsertUser,
  users,
  videoViews,
  videos,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;
export const EARNINGS_RATE_PER_1000 = 0.15;
export const SUPPORTED_PLATFORMS = ["YouTube", "Instagram", "X"] as const;
export const PRODUCTION_STATUSES = ["فكرة", "قيد الإنتاج", "منشور"] as const;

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
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;
  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  const textFields = ["name", "email", "loginMethod"] as const;
  for (const field of textFields) {
    if (user[field] !== undefined) {
      values[field] = user[field] ?? null;
      updateSet[field] = user[field] ?? null;
    }
  }
  if (user.lastSignedIn !== undefined) {
    values.lastSignedIn = user.lastSignedIn;
    updateSet.lastSignedIn = user.lastSignedIn;
  }
  if (user.role !== undefined) {
    values.role = user.role;
    updateSet.role = user.role;
  } else if (user.openId === ENV.ownerOpenId) {
    values.role = "admin";
    updateSet.role = "admin";
  }
  values.lastSignedIn ??= new Date();
  updateSet.lastSignedIn ??= new Date();
  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

export async function listVideos(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(videos).where(eq(videos.userId, userId)).orderBy(desc(videos.updatedAt));
}

export async function getVideo(userId: number, id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(videos).where(and(eq(videos.userId, userId), eq(videos.id, id))).limit(1);
  return result[0];
}

export async function listVideoViews(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select({ view: videoViews, video: videos })
    .from(videoViews)
    .innerJoin(videos, eq(videoViews.videoId, videos.id))
    .where(eq(videos.userId, userId));
}

export async function listHooks(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(hookTemplates).where(eq(hookTemplates.userId, userId)).orderBy(desc(hookTemplates.createdAt));
}

export async function listAiGenerations(userId: number, videoId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(aiGenerations).where(and(eq(aiGenerations.userId, userId), eq(aiGenerations.videoId, videoId))).orderBy(desc(aiGenerations.createdAt));
}
