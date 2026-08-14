import { beforeEach, describe, expect, it, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

const dbState = vi.hoisted(() => ({ updateValues: null as unknown, deleteCalls: [] as unknown[], insertValues: null as unknown, llmContent: JSON.stringify({ content: "I had ONE corner to save the race…\nCould you make this move?" }) }));

const fakeVideo = {
  id: 101,
  userId: 1,
  title: "Last corner save",
  hook: "I had ONE corner to save the race…",
  targetPlatform: "YouTube" as const,
  status: "فكرة" as const,
  script: "",
  description: "",
  hashtags: "",
  complianceNotes: "",
  plannedPublishDate: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

vi.mock("./_core/llm", () => ({
  invokeLLM: vi.fn(async () => ({ model: "claude-haiku-4-5", choices: [{ message: { content: dbState.llmContent } }] })),
}));

vi.mock("./db", () => ({
  EARNINGS_RATE_PER_1000: 0.15,
  SUPPORTED_PLATFORMS: ["YouTube", "Instagram", "X"],
  PRODUCTION_STATUSES: ["فكرة", "قيد الإنتاج", "منشور"],
  getDb: vi.fn(async () => ({
    insert: () => ({
      values: (values: unknown) => { dbState.insertValues = values; return {
        $returningId: async () => [{ id: 101 }],
        onDuplicateKeyUpdate: async () => undefined,
      }; },
    }),
    select: () => ({ from: () => ({ where: () => ({ limit: async () => [{ id: 201, userId: 1, videoId: 101, type: "hook", content: "Saved AI hook", model: "claude-haiku-4-5", createdAt: new Date() }] }) }) }),
    update: () => ({ set: (values: unknown) => { dbState.updateValues = values; return { where: async () => undefined }; } }),
    delete: () => ({ where: async (condition: unknown) => { dbState.deleteCalls.push(condition); } }),
  })),
  getVideo: vi.fn(async () => fakeVideo),
  listVideos: vi.fn(async () => [
    { ...fakeVideo, status: "منشور" as const },
    { ...fakeVideo, id: 102, title: "Rain setup", status: "فكرة" as const },
  ]),
  listVideoViews: vi.fn(async () => [
    { view: { id: 1, videoId: 101, platform: "YouTube" as const, views: 12500, updatedAt: new Date() }, video: fakeVideo },
    { view: { id: 2, videoId: 101, platform: "Instagram" as const, views: 2500, updatedAt: new Date() }, video: fakeVideo },
  ]),
  listHooks: vi.fn(async () => []),
  listAiGenerations: vi.fn(async () => []),
  upsertUser: vi.fn(),
  getUserByOpenId: vi.fn(),
}));

function caller() {
  const ctx: TrpcContext = {
    user: { id: 1, openId: "test-user", email: "test@example.com", name: "Test User", loginMethod: "test", role: "user", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
  return appRouter.createCaller(ctx);
}

describe("content rewards success paths", () => {
  beforeEach(() => { vi.clearAllMocks(); dbState.updateValues = null; dbState.deleteCalls = []; dbState.insertValues = null; dbState.llmContent = JSON.stringify({ content: "I had ONE corner to save the race…\nCould you make this move?" }); });

  it("creates a video for the authenticated user", async () => {
    const result = await caller().videos.create({ title: "Last corner save", targetPlatform: "YouTube", status: "فكرة" });
    expect(result?.id).toBe(101);
    expect(result?.title).toBe("Last corner save");
  });

  it("updates a video and preserves the protected owner scope", async () => {
    const result = await caller().videos.update({ id: 101, title: "Updated race", targetPlatform: "Instagram", status: "قيد الإنتاج" });
    expect(result?.id).toBe(101);
    expect(dbState.updateValues).toMatchObject({ title: "Updated race", targetPlatform: "Instagram", status: "قيد الإنتاج" });
  });

  it("removes a video and its performance rows", async () => {
    await expect(caller().videos.remove({ id: 101 })).resolves.toEqual({ success: true });
    expect(dbState.deleteCalls).toHaveLength(2);
  });

  it("returns fixed-rate earnings when views are updated", async () => {
    const result = await caller().videos.views({ videoId: 101, platform: "YouTube", views: 12500 });
    expect(result).toEqual({ views: 12500, earnings: 1.875 });
  });

  it("generates and persists an English AI hook without the JSON wrapper", async () => {
    const result = await caller().ai.generate({ videoId: 101, type: "hook", angle: "last corner save" });
    expect(result.id).toBe(101);
    expect(result.content).toContain("I had ONE corner");
    expect(result.content).not.toContain('"content"');
    expect(dbState.insertValues).toMatchObject({ userId: 1, videoId: 101, type: "hook", content: result.content, model: "claude-haiku-4-5" });
  });

  it("rejects malformed AI structured output", async () => {
    dbState.llmContent = "not-json";
    await expect(caller().ai.generate({ videoId: 101, type: "hook" })).rejects.toThrow("malformed structured output");
  });

  it("rejects empty AI structured output", async () => {
    dbState.llmContent = JSON.stringify({ content: "" });
    await expect(caller().ai.generate({ videoId: 101, type: "script" })).rejects.toThrow("empty content");
  });

  it("applies a saved AI generation to the video field", async () => {
    await expect(caller().ai.applyGeneration({ generationId: 201, videoId: 101 })).resolves.toEqual({ success: true, appliedType: "hook" });
    expect(dbState.updateValues).toEqual({ hook: "Saved AI hook" });
  });

  it("aggregates dashboard published count, views, and earnings", async () => {
    const result = await caller().dashboard.summary();
    expect(result.publishedVideos).toBe(1);
    expect(result.totalViews).toBe(15000);
    expect(result.estimatedEarnings).toBeCloseTo(2.25);
  });
});
