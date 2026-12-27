import { DEFAULT_EMAIL_SENDER } from "@/config";
import { transporter } from "@/lib/mailer";
import { prisma } from "@/lib/prisma";
import { redis } from "@/lib/redis";
import { EmailCreateInput, EmailEvent } from "./email.schema";

type SendEmailOptions = EmailCreateInput & {
  senderOverrideAllowed?: boolean;
};

const SENT_EVENT_TTL_SECONDS = 60 * 60 * 24 * 30;
const EVENT_LOCK_TTL_SECONDS = 300;

const SENSITIVE_EMAIL_SOURCE_RE =
  /verif|password|reset|otp|auth|registration/i;

const sanitizeEmailBodyForStorage = (source: string, body: string) => {
  if (!SENSITIVE_EMAIL_SOURCE_RE.test(source)) {
    return body;
  }
  return body.replace(/\b\d{4,8}\b/g, "[REDACTED]");
};

const persistEmail = async (
  input: EmailCreateInput,
  sender: string,
  info: Awaited<ReturnType<typeof transporter.sendMail>>,
) => {
  await prisma.email.create({
    data: {
      sender,
      recipient: input.recipient,
      subject: input.subject,
      body: sanitizeEmailBodyForStorage(input.source, input.body),
      source: input.source,
      messageId: info.messageId,
      response: info.response,
      acceptedCount: info.accepted.length,
    },
  });
};

export const sendEmailMessage = async ({
  senderOverrideAllowed = false,
  ...input
}: SendEmailOptions) => {
  const from =
    input.sender && senderOverrideAllowed ? input.sender : DEFAULT_EMAIL_SENDER;

  const info = await transporter.sendMail({
    from,
    to: input.recipient,
    subject: input.subject,
    text: input.body,
  });

  if (info.rejected.length) {
    throw new Error(`Email rejected: ${info.rejected.join(", ")}`);
  }

  await persistEmail(input, from, info);

  return {
    messageId: info.messageId,
  };
};

export const sendEmailFromEvent = async (event: EmailEvent) => {
  const sentKey = `email-event:sent:${event.eventId}`;
  const lockKey = `email-event:lock:${event.eventId}`;

  if (await redis.get(sentKey)) {
    return;
  }

  const lockAcquired = await redis.set(
    lockKey,
    "1",
    "EX",
    EVENT_LOCK_TTL_SECONDS,
    "NX",
  );
  if (!lockAcquired) {
    return;
  }

  try {
    await sendEmailMessage(event);
    await redis.set(sentKey, "1", "EX", SENT_EVENT_TTL_SECONDS);
  } catch (error) {
    await redis.del(lockKey);
    throw error;
  }
};

export const dispatchEmailEvent = (event: EmailEvent) => {
  void sendEmailFromEvent(event).catch((err) => {
    console.error(`[email] Failed to send event ${event.eventId}:`, err);
  });
};

export const listEmails = async ({
  page,
  limit,
  recipient,
  source,
}: {
  page: number;
  limit: number;
  recipient?: string;
  source?: string;
}) => {
  const where = {
    ...(recipient ? { recipient } : {}),
    ...(source ? { source } : {}),
  };

  const [emails, total] = await Promise.all([
    prisma.email.findMany({
      where,
      orderBy: {
        sentAt: "desc",
      },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.email.count({ where }),
  ]);

  return {
    emails: emails.map((email) => ({
      ...email,
      body: sanitizeEmailBodyForStorage(email.source, email.body),
    })),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const deleteEmailRecord = async (id: string) => {
  const existing = await prisma.email.findUnique({ where: { id } });
  if (!existing) {
    return { status: "not_found" as const };
  }

  await prisma.email.delete({ where: { id } });
  return { status: "deleted" as const, email: existing };
};
