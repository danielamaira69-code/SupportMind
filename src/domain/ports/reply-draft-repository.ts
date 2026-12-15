export interface NewReplyDraft {
  requestId: string;
  createdById: string;
  suggestedText: string;
  provider: string;
  model: string;
  latencyMs: number;
  fallbackUsed: boolean;
}

export interface ActiveReplyDraft {
  id: string;
  suggestedText: string;
  editedText: string | null;
  provider: string;
  model: string;
  latencyMs: number;
  fallbackUsed: boolean;
  createdAt: Date;
}

export interface ReplyDraftRepository {
  create(data: NewReplyDraft): Promise<{ id: string }>;
  findRecentTexts(requestId: string, limit: number): Promise<string[]>;
  findLatestDraft(requestId: string): Promise<ActiveReplyDraft | null>;
  discard(data: { id: string; requestId: string; editedText?: string }): Promise<boolean>;
  publish(data: {
    id: string;
    requestId: string;
    actorId: string;
    content: string;
  }): Promise<boolean>;
}
