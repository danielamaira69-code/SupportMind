import { NextResponse } from "next/server";
import { NotFoundError } from "@/domain/errors/app-error";
import { requireActor } from "@/app/(app)/current-actor";
import { container } from "@/infrastructure/container";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const actor = await requireActor();

  const attachment = await container.getAttachment(id);
  if (!attachment) {
    return NextResponse.json({ error: "Adjunto no encontrado" }, { status: 404 });
  }

  try {
    await container.getRequest(actor, attachment.requestId);
  } catch (error) {
    if (error instanceof NotFoundError) {
      return NextResponse.json({ error: "No autorizado" }, { status: 404 });
    }
    throw error;
  }

  const buffer = await container.readAttachmentBytes(attachment.storageKey);
  const safeName = attachment.fileName.replace(/["\r\n]/g, "_");

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": attachment.mimeType,
      "Content-Disposition": `inline; filename="${safeName}"`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}