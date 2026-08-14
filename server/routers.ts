import { COOKIE_NAME } from "@shared/const";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { aiGenerations, hookTemplates, videoViews, videos } from "../drizzle/schema";
import {
  EARNINGS_RATE_PER_1000,
  getDb,
  getVideo,
  listAiGenerations,
  listHooks,
  listVideoViews,
  listVideos,
  PRODUCTION_STATUSES,
  SUPPORTED_PLATFORMS,
} from "./db";
import { invokeLLM } from "./_core/llm";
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
  ai: router({
    list: protectedProcedure.input(z.object({ videoId: z.number().int().positive() })).query(({ ctx, input }) => listAiGenerations(ctx.user.id, input.videoId)),
    generate: protectedProcedure.input(z.object({ videoId: z.number().int().positive(), type: z.enum(["hook", "script"]), angle: z.string().max(240).optional().default("high-stakes Sim Racing moment"), notes: z.string().max(1000).optional().default("") })).mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database is not available");
      const video = await getVideo(ctx.user.id, input.videoId);
      if (!video) throw new Error("Video not found");
      const task = input.type === "hook" ? "Create five short, scroll-stopping English Hooks" : "Write one polished English script for a 20-30 second vertical Short";
      const response = await invokeLLM({
        model: "claude-haiku-4-5",
        maxTokens: 1400,
        messages: [
          { role: "system", content: "You are an elite US short-form motorsports copywriter. Write original English content for Sim Racing Shorts. Avoid copyrighted race footage claims, gambling promises, fake results, and unsupported facts. Make the output concise, natural, and ready for a creator to edit." },
          { role: "user", content: `${task}. Return only JSON matching the schema. Video title: ${video.title}. Existing Hook: ${video.hook || "none"}. Target platform: ${video.targetPlatform}. Angle: ${input.angle}. Creator notes: ${input.notes || "none"}. For a hook, separate five options with new lines. For a script, include a strong first-second Hook, visual beats, voiceover, and a final comment CTA.` },
        ],
        responseFormat: { type: "json_schema", json_schema: { name: "short_form_generation", strict: true, schema: { type: "object", properties: { content: { type: "string" } }, required: ["content"], additionalProperties: false } } },
      });
      const rawContent = response.choices[0]?.message?.content;
      if (typeof rawContent !== "string") throw new Error("AI returned empty content");
      let parsed: { content?: string };
      try { parsed = JSON.parse(rawContent) as { content?: string }; } catch { throw new Error("AI returned malformed structured output"); }
      const content = parsed.content?.trim() || "";
      if (!content) throw new Error("AI returned empty content");
      const [created] = await db.insert(aiGenerations).values({ userId: ctx.user.id, videoId: input.videoId, type: input.type, content, prompt: `${input.angle} ${input.notes}`.trim(), model: response.model || "claude-haiku-4-5" }).$returningId();
      return { id: created.id, videoId: input.videoId, type: input.type, content, model: response.model || "claude-haiku-4-5" };
    }),
    applyGeneration: protectedProcedure.input(z.object({ generationId: z.number().int().positive(), videoId: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database is not available");
      const video = await getVideo(ctx.user.id, input.videoId);
      if (!video) throw new Error("Video not found");
      const rows = await db.select().from(aiGenerations).where(and(eq(aiGenerations.id, input.generationId), eq(aiGenerations.videoId, input.videoId), eq(aiGenerations.userId, ctx.user.id))).limit(1);
      const generation = rows[0];
      if (!generation) throw new Error("Generation not found");
      await db.update(videos).set(generation.type === "hook" ? { hook: generation.content } : { script: generation.content }).where(and(eq(videos.id, input.videoId), eq(videos.userId, ctx.user.id)));
      return { success: true, appliedType: generation.type } as const;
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
