import type { Prisma } from "@prisma/client";
import type { AuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const recordAuditLog = (params: {
  actor: AuthenticatedUser;
  action: string;
  entity: string;
  entityId?: string;
  metadata?: Prisma.InputJsonValue;
}) => {
  void prisma.auditLog
    .create({
      data: {
        actorId: params.actor.id,
        actorEmail: params.actor.email,
        action: params.action,
        entity: params.entity,
        entityId: params.entityId,
        metadata: params.metadata,
      },
    })
    .catch((err) => {
      console.error("[audit] Failed to write audit log:", err);
    });
};

export const slugify = (value: string) => {
  const slug = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || `item-${Date.now().toString(36)}`;
};
