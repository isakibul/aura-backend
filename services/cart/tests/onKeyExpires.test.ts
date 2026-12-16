import { beforeEach, describe, expect, it, vi } from "vitest";

const recorded = vi.hoisted(() => ({
  configCalls: [] as unknown[][],
  subscribeCalls: [] as unknown[][],
  messageHandler: undefined as ((ch: string, message: string) => Promise<void>) | undefined,
}));

const redisInstance = vi.hoisted(() => ({
  config: vi.fn((...args: unknown[]) => {
    recorded.configCalls.push(args);
  }),
  subscribe: vi.fn((...args: unknown[]) => {
    recorded.subscribeCalls.push(args);
  }),
  on: vi.fn((event: string, cb: (ch: string, message: string) => Promise<void>) => {
    if (event === "message") {
      recorded.messageHandler = cb;
    }
  }),
}));

const clearCartMock = vi.hoisted(() => vi.fn());

vi.mock("ioredis", () => ({
  Redis: vi.fn(() => redisInstance),
}));

vi.mock("@/services", () => ({
  clearCart: clearCartMock,
}));

import "@/events/onKeyExpires";

describe("cart key expiration listener", () => {
  beforeEach(() => {
    clearCartMock.mockReset();
  });

  it("subscribes to keyspace expiration events and clears expired cart sessions", async () => {
    expect(recorded.configCalls).toContainEqual([
      "SET",
      "notify-keyspace-events",
      "Ex",
    ]);
    expect(recorded.subscribeCalls).toContainEqual(["__keyevent@0__:expired"]);
    expect(recorded.messageHandler).toBeDefined();

    clearCartMock.mockResolvedValue(true);
    await recorded.messageHandler!("__keyevent@0__:expired", "sessions:sess-99");
    expect(clearCartMock).toHaveBeenCalledWith("sess-99");
  });

  it("ignores non-session expired keys", async () => {
    await recorded.messageHandler!("__keyevent@0__:expired", "other:key-1");
    expect(clearCartMock).not.toHaveBeenCalled();
  });
});
