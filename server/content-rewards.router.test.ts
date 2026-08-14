import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function createCaller() {
  const ctx: TrpcContext = {
    user: {
      id: 1,
      openId: "test-user",
      email: "test@example.com",
      name: "Test User",
      loginMethod: "test",
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
  return appRouter.createCaller(ctx);
}

describe("content rewards router", () => {
  it("exposes the fixed campaign contract through the public procedure", async () => {
    const caller = appRouter.createCaller({ user: null, req: {} as TrpcContext["req"], res: {} as TrpcContext["res"] });
    const result = await caller.campaign.constants();
    expect(result.ratePerThousand).toBe(0.15);
    expect(result.platforms).toEqual(["YouTube", "Instagram", "X"]);
    expect(result.statuses).toEqual(["فكرة", "قيد الإنتاج", "منشور"]);
  });

  it("rejects an unsupported platform before touching the database", async () => {
    const caller = createCaller();
    await expect(caller.videos.create({ title: "Invalid", targetPlatform: "TikTok", status: "فكرة" } as never)).rejects.toThrow();
  });

  it("rejects an unsupported production status before touching the database", async () => {
    const caller = createCaller();
    await expect(caller.videos.create({ title: "Invalid", targetPlatform: "YouTube", status: "Draft" } as never)).rejects.toThrow();
  });

  it("rejects unsupported view platforms through the protected procedure", async () => {
    const caller = createCaller();
    await expect(caller.videos.views({ videoId: 1, platform: "TikTok", views: 10 } as never)).rejects.toThrow();
  });
});
