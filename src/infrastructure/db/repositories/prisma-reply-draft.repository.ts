import type {
  ActiveReplyDraft,
  NewReplyDraft,
  ReplyDraftRepository,
} from "@/domain/ports/reply-draft-repository";
import { prisma } from "@/infrastructure/db/client";

export class PrismaReplyDraftRepository implements ReplyDraftRepository {
  async create(data: NewReplyDraft): Promise<{ id: string }> {
    return prisma.replyDraft.create({
      data,
      select: { id: true },
    });
  }

  async findRecentTexts(requestId: string, limit: number): Promise<string[]> {
    const rows = await prisma.replyDraft.findMany({
      where: { requestId },
      orderBy: { createdAt: "desc" },
      take: limit,
      select: { suggestedText: true, editedText: true },
    });
    return rows.map((row) => row.editedText ?? row.suggestedText);
  }

  async findLatestDraft(requestId: string): Promise<ActiveReplyDraft | null> {
    return prisma.replyDraft.findFirst({
      where: { requestId, status: "DRAFT" },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        suggestedText: true,
        editedText: true,
        provider: true,
        model: true,
        latencyMs: true,
        fallbackUsed: true,
        createdAt: true,
      },
    });
  }

  async discard(data: {
    id: string;
    requestId: string;
    editedText?: string;
  }): Promise<boolean> {
    const updated = await prisma.replyDraft.updateMany({
      where: { id: data.id, requestId: data.requestId, status: "DRAFT" },
      data: {
        status: "DISCARDED",
        ...(data.editedText ? { editedText: data.editedText } : {}),
      },
    });
    return updated.count === 1;
  }

  // Reclamar el borrador y publicar el comentario dentro de la misma
  // transacción evita dobles publicaciones por clics repetidos o concurrencia.
  async publish(data: {
    id: string;
    requestId: string;
    actorId: string;
    content: string;
  }): Promise<boolean> {
    return prisma.$transaction(async (tx) => {
      const draft = await tx.replyDraft.findFirst({
        where: {
          id: data.id,
          requestId: data.requestId,
          status: "DRAFT",
        },
        select: { id: true },
      });
      if (!draft) return false;

      const claimed = await tx.replyDraft.updateMany({
        where: { id: data.id, status: "DRAFT" },
        data: {
          status: "PUBLISHED",
          editedText: data.content,
          approvedById: data.actorId,
          approvedAt: new Date(),
        },
      });
      if (claimed.count !== 1) return false;

      await tx.requestComment.create({
        data: {
          requestId: data.requestId,
          authorId: data.actorId,
          content: data.content,
          visibility: "PUBLIC",
        },
      });
      await tx.requestHistory.create({
        data: {
          requestId: data.requestId,
          actorId: data.actorId,
          action: "REPLY_PUBLISHED",
          toValue: "Respuesta pública aprobada",
        },
      });
      return true;
    });
  }
}
