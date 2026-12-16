import { beforeEach, describe, expect, it, vi } from "vitest";

const handlers = vi.hoisted(() => new Map<string, (msg: string) => Promise<void>>());
const receiveFromQueueMock = vi.hoisted(() =>
  vi.fn(
    async (
      queueName: string,
      _routingKey: string,
      _exchange: string,
      cb: (msg: string) => Promise<void>,
    ) => {
      handlers.set(queueName, cb);
    },
  ),
);
const sendEmailFromEventMock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/rabbitmq", () => ({
  receiveFromQueue: receiveFromQueueMock,
}));

vi.mock("@/services/email.service", () => ({
  sendEmailFromEvent: sendEmailFromEventMock,
}));

import "@/receiver";

describe("email RabbitMQ receiver", () => {
  beforeEach(() => {
    sendEmailFromEventMock.mockReset();
  });

  it("registers all three email consumers", () => {
    expect(handlers.has("email.order_confirmation.requested")).toBe(true);
    expect(handlers.has("email.verification.requested")).toBe(true);
    expect(handlers.has("email.verification_success.requested")).toBe(true);
  });

  it("parses and dispatches order confirmation event", async () => {
    sendEmailFromEventMock.mockResolvedValue(undefined);
    const handler = handlers.get("email.order_confirmation.requested")!;

    await handler(
      JSON.stringify({
        eventId: "ord-1:email",
        orderId: "ord-1",
        recipient: "buyer@example.com",
        subject: "Order Confirmation",
        body: "Thanks!",
        source: "Checkout",
      }),
    );

    expect(sendEmailFromEventMock).toHaveBeenCalledWith(
      expect.objectContaining({
        eventId: "ord-1:email",
        orderId: "ord-1",
        recipient: "buyer@example.com",
      }),
    );
  });

  it("rejects malformed email verification event payloads", async () => {
    const handler = handlers.get("email.verification.requested")!;

    await expect(
      handler(JSON.stringify({ recipient: "not-an-email" })),
    ).rejects.toThrow();
    expect(sendEmailFromEventMock).not.toHaveBeenCalled();
  });
});
