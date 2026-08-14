import { COOKIE_NAME } from "@shared/const";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { hookTemplates, videoViews, videos } from "../drizzle/schema";
import {
  EARNINGS_RATE_PER_1000,
  getDb,
  getVideo,
  listHooks,
  listVideoViews,
  listVideos,
  PRODUCTION_STATUSES,
  SUPPORTED_PLATFORMS,
} from "./db";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";

const platformSchema = z.enum(SUPPORTED_PLATFORMS);
const statusSchema = z.enum(PRODUCTION_STATUSES);
const videoInput = z.object({
  title: z.string().min(1).max(255),
  hook: z.string().max(5000).optional().default(""),
  targetPlatform: platformSchema.default("YouTube"),
  status: statusSchema.default("فكرة"),
  script: z.string().optional().default(""),
  description: z.string().optional().default(""),
  hashtags: z.string().optional().default(""),
  complianceNotes: z.string().optional().default(""),
  plannedPublishDate: z.coerce.date().nullable().optional(),
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  campaign: router({
    constants: publicProcedure.query(() => ({
      ratePerThousand: EARNINGS_RATE_PER_1000,
      platforms: SUPPORTED_PLATFORMS,
      statuses: PRODUCTION_STATUSES,
      requirements: [
        "يجب أن يتضمن الفيديو محتوى سباقات أو Sim Racing أصليًا.",
        "يجب إبقاء شعار MODO.US واضحًا في Header وFooter طوال الفيديو.",
        "يجب مراجعة Logo Guidelines قبل النشر.",
        "الجمهور المطلوب للحملة هو الجمهور الأمريكي.",
        "الحسابات الجديدة أو غير الناضجة قد لا تكون مؤهلة.",
      ],
      payoutRates: [
        { platform: "YouTube", rate: 0.15 },
        { platform: "Instagram", rate: 0.15 },
        { platform: "X", rate: 0.15 },
      ],
    })),
  }),
  videos: router({
    list: protectedProcedure.query(({ ctx }) => listVideos(ctx.user.id)),
    get: protectedProcedure.input(z.object({ id: z.number().int().positive() })).query(({ ctx, input }) => getVideo(ctx.user.id, input.id)),
    create: protectedProcedure.input(videoInput).mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database is not available");
      const [created] = await db.insert(videos).values({ ...input, userId: ctx.user.id }).$returningId();
      return getVideo(ctx.user.id, created.id);
    }),
    update: protectedProcedure.input(videoInput.extend({ id: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database is not available");
      const { id, ...values } = input;
      const existing = await getVideo(ctx.user.id, id);
      if (!existing) throw new Error("Video not found");
      await db.update(videos).set(values).where(and(eq(videos.id, id), eq(videos.userId, ctx.user.id)));
      return getVideo(ctx.user.id, id);
    }),
    remove: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database is not available");
      await db.delete(videoViews).where(eq(videoViews.videoId, input.id));
      await db.delete(videos).where(and(eq(videos.id, input.id), eq(videos.userId, ctx.user.id)));
      return { success: true } as const;
    }),
    views: protectedProcedure.input(z.object({ videoId: z.number().int().positive(), platform: platformSchema, views: z.number().int().min(0) })).mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database is not available");
      const video = await getVideo(ctx.user.id, input.videoId);
      if (!video) throw new Error("Video not found");
      await db.insert(videoViews).values(input).onDuplicateKeyUpdate({ set: { views: input.views, updatedAt: new Date() } });
      return { views: input.views, earnings: (input.views / 1000) * EARNINGS_RATE_PER_1000 };
    }),
    performance: protectedProcedure.query(async ({ ctx }) => {
      const rows = await listVideoViews(ctx.user.id);
      return rows.map(({ view, video }) => ({ ...view, videoTitle: video.title, earnings: (view.views / 1000) * EARNINGS_RATE_PER_1000 }));
    }),
  }),
  hooks: router({
    list: protectedProcedure.query(({ ctx }) => listHooks(ctx.user.id)),
    create: protectedProcedure.input(z.object({ title: z.string().min(1).max(160), content: z.string().min(1), category: z.string().max(80).default("Race moment") })).mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database is not available");
      const [created] = await db.insert(hookTemplates).values({ ...input, userId: ctx.user.id }).$returningId();
      return { id: created.id, ...input };
    }),
  }),
  dashboard: router({
    summary: protectedProcedure.query(async ({ ctx }) => {
      const [allVideos, allViews] = await Promise.all([listVideos(ctx.user.id), listVideoViews(ctx.user.id)]);
      const publishedVideos = allVideos.filter(video => video.status === "منشور").length;
      const totalViews = allViews.reduce((sum, row) => sum + row.view.views, 0);
      return {
        publishedVideos,
        totalViews,
        estimatedEarnings: (totalViews / 1000) * EARNINGS_RATE_PER_1000,
        plannedVideos: allVideos.filter(video => video.status !== "منشور").length,
      };
    }),
  }),
});

export type AppRouter = typeof appRouter;
