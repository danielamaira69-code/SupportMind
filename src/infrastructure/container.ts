import { makeAiOrchestrator } from "@/application/ai/ai-orchestrator";
import { makeAiReplyGenerator } from "@/application/ai/generate-reply";
import { makeAiContextSummarizer } from "@/application/ai/summarize-context";
import {
  makeCreateCategory,
  makeCreateDepartment,
  makeCreateManagedUser,
  makeDeleteCategory,
  makeDeleteDepartment,
  makeGetAdminOverview,
  makeUpdateManagedUser,
} from "@/application/admin/manage-admin";
import { makeAuthenticateUser } from "@/application/auth/authenticate-user";
import { makeCheckLoginThrottle } from "@/application/auth/check-login-throttle";
import { makeCheckResetToken } from "@/application/auth/check-reset-token";
import { makeRegisterClient } from "@/application/auth/register-client";
import { makeRequestPasswordReset } from "@/application/auth/request-password-reset";
import { makeResetPassword } from "@/application/auth/reset-password";
import { makeThrottle } from "@/application/auth/throttle";
import { makeGetDashboardOverview } from "@/application/dashboard/get-dashboard-overview";
import { makeGetIntelligenceOverview } from "@/application/intelligence/get-intelligence-overview";
import { makeAddComment } from "@/application/requests/add-comment";
import { makeAnalyzeRequest } from "@/application/requests/analyze-request";
import { makeChangeRequest } from "@/application/requests/change-request";
import { makeCreateRequest } from "@/application/requests/create-request";
import { makeDeleteRequest } from "@/application/requests/delete-request";
import { makeDiscardReplyDraft } from "@/application/requests/discard-reply-draft";
import { makeEditRequest } from "@/application/requests/edit-request";
import { makeGenerateReply } from "@/application/requests/generate-reply";
import { makeGetActiveReplyDraft } from "@/application/requests/get-active-reply-draft";
import { makeGetAssignableAgents } from "@/application/requests/get-assignable-agents";
import { makeGetRequest } from "@/application/requests/get-request";
import { makeListRequests } from "@/application/requests/list-requests";
import { makePublishReplyDraft } from "@/application/requests/publish-reply-draft";
import { makeRateSatisfaction } from "@/application/requests/rate-satisfaction";
import { makeRetryAnalysis } from "@/application/requests/retry-analysis";
import { makeSummarizeRequestContext } from "@/application/requests/summarize-request-context";
import type { AiProvider } from "@/domain/ports/ai-provider";
import { BcryptHasher } from "@/infrastructure/auth/bcrypt-hasher";
import { CryptoTokens } from "@/infrastructure/auth/crypto-tokens";
import { getEnv } from "@/infrastructure/config/env";
import { GeminiProvider } from "@/infrastructure/ai/gemini-provider";
import { GroqProvider } from "@/infrastructure/ai/groq-provider";
import { prisma } from "@/infrastructure/db/client";
import { PrismaAdminRepository } from "@/infrastructure/db/repositories/prisma-admin.repository";
import { PrismaAuthAttemptRepository } from "@/infrastructure/db/repositories/prisma-auth-attempt.repository";
import { PrismaDashboardRepository } from "@/infrastructure/db/repositories/prisma-dashboard.repository";
import { PrismaIntelligenceRepository } from "@/infrastructure/db/repositories/prisma-intelligence.repository";
import { PrismaPasswordResetRepository } from "@/infrastructure/db/repositories/prisma-password-reset.repository";
import { NodemailerMailer } from "@/infrastructure/mail/nodemailer-mailer";
import { PrismaAnalysisRepository } from "@/infrastructure/db/repositories/prisma-analysis.repository";
import { PrismaRequestRepository } from "@/infrastructure/db/repositories/prisma-request.repository";
import { PrismaReplyDraftRepository } from "@/infrastructure/db/repositories/prisma-reply-draft.repository";
import { PrismaUserRepository } from "@/infrastructure/db/repositories/prisma-user.repository";
import { LocalAttachmentStorage } from "@/infrastructure/files/local-attachment-storage";
import { extractPdfTextForAi } from "@/infrastructure/files/pdf-text-extractor";
import { PgBossQueue } from "@/infrastructure/queue/pg-boss-queue";

const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";
const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";

const env = getEnv();

const users = new PrismaUserRepository();
const requests = new PrismaRequestRepository();
const replyDrafts = new PrismaReplyDraftRepository();
const analysis = new PrismaAnalysisRepository();
const dashboard = new PrismaDashboardRepository();
const intelligence = new PrismaIntelligenceRepository();
const admin = new PrismaAdminRepository();
const attachments = new LocalAttachmentStorage();
const hasher = new BcryptHasher();
const queue = new PgBossQueue();
const passwordResets = new PrismaPasswordResetRepository();
const secureTokens = new CryptoTokens();
const mailer = new NodemailerMailer();
const throttle = makeThrottle({ attempts: new PrismaAuthAttemptRepository(), tokens: secureTokens });

const available: Record<string, AiProvider | undefined> = {
  gemini: env.GEMINI_API_KEY
    ? new GeminiProvider(env.GEMINI_API_KEY, env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL)
    : undefined,
  groq: env.GROQ_API_KEY
    ? new GroqProvider(env.GROQ_API_KEY, env.GROQ_MODEL || DEFAULT_GROQ_MODEL)
    : undefined,
};

const order = (env.AI_PROVIDER_ORDER || "gemini,groq")
  .split(",")
  .map((name) => name.trim().toLowerCase());
const providers: AiProvider[] = [...new Set(order)]
  .map((name) => available[name])
  .filter((provider): provider is AiProvider => provider !== undefined);
const generateAnalysis = makeAiOrchestrator({ providers, timeoutMs: env.AI_TIMEOUT_MS });
const generateAiReply = makeAiReplyGenerator({
  providers,
  timeoutMs: env.AI_TIMEOUT_MS,
});
const summarizeAiContext = makeAiContextSummarizer({
  providers,
  timeoutMs: env.AI_TIMEOUT_MS,
});

export const container = {
  authenticateUser: makeAuthenticateUser({ users, hasher, throttle }),
  checkLoginThrottle: makeCheckLoginThrottle({ throttle }),
  requestPasswordReset: makeRequestPasswordReset({
    users,
    resets: passwordResets,
    tokens: secureTokens,
    mailer,
    throttle,
    appUrl: env.APP_URL.replace(/\/$/, ""),
  }),
  checkResetToken: makeCheckResetToken({ resets: passwordResets, tokens: secureTokens }),
  resetPassword: makeResetPassword({ resets: passwordResets, tokens: secureTokens, hasher }),
  registerClient: makeRegisterClient({ users, hasher }),
  getDashboardOverview: makeGetDashboardOverview({ dashboard }),
  getIntelligenceOverview: makeGetIntelligenceOverview({
    intelligence,
    getConfiguredProviders: () => providers.map((provider) => provider.name),
  }),
  getAdminOverview: makeGetAdminOverview({ admin }),
  createManagedUser: makeCreateManagedUser({ admin, hasher }),
  updateManagedUser: makeUpdateManagedUser({ admin }),
  createDepartment: makeCreateDepartment({ admin }),
  deleteDepartment: makeDeleteDepartment({ admin }),
  createCategory: makeCreateCategory({ admin }),
  deleteCategory: makeDeleteCategory({ admin }),
  createRequest: makeCreateRequest({
    requests,
    queue,
    attachments,
    extractPdfText: extractPdfTextForAi,
  }),
  listRequests: makeListRequests({ requests }),
  getRequest: makeGetRequest({ requests }),
  changeRequest: makeChangeRequest({ requests, users }),
  getAssignableAgents: makeGetAssignableAgents({ users }),
  addComment: makeAddComment({ requests }),
  editRequest: makeEditRequest({ requests }),
  deleteRequest: makeDeleteRequest({ requests }),
  rateSatisfaction: makeRateSatisfaction({ requests }),
  getAttachment: (attachmentId: string) =>
    prisma.requestAttachment.findUnique({
      where: { id: attachmentId },
      select: {
        id: true,
        requestId: true,
        fileName: true,
        mimeType: true,
        storageKey: true,
      },
    }),
  readAttachmentBytes: (storageKey: string) => attachments.readStreamOrBuffer(storageKey),
  analyzeRequest: makeAnalyzeRequest({ analysis, generate: generateAnalysis }),
  retryAnalysis: makeRetryAnalysis({ requests, analysis, queue }),
  generateReply: makeGenerateReply({ requests, generate: generateAiReply, drafts: replyDrafts }),
  summarizeContext: makeSummarizeRequestContext({ requests, summarize: summarizeAiContext }),
  getActiveReplyDraft: makeGetActiveReplyDraft({ requests, drafts: replyDrafts }),
  discardReplyDraft: makeDiscardReplyDraft({ requests, drafts: replyDrafts }),
  publishReplyDraft: makePublishReplyDraft({ requests, drafts: replyDrafts }),
  requeueStaleAnalyses: (olderThan: Date) => analysis.requeueStale(olderThan),
  aiProviders: providers,
  aiProviderNames: providers.map((provider) => provider.name),
  getAnalysisCatalog: () => analysis.getCatalog(),
};