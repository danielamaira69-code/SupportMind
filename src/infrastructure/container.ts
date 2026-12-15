import { makeAiOrchestrator } from "@/application/ai/ai-orchestrator";
import { makeAiReplyGenerator } from "@/application/ai/generate-reply";
import { makeAiContextSummarizer } from "@/application/ai/summarize-context";
import { makeAuthenticateUser } from "@/application/auth/authenticate-user";
import { makeCheckLoginThrottle } from "@/application/auth/check-login-throttle";
import { makeCheckResetToken } from "@/application/auth/check-reset-token";
import { makeRegisterClient } from "@/application/auth/register-client";
import { makeRequestPasswordReset } from "@/application/auth/request-password-reset";
import { makeResetPassword } from "@/application/auth/reset-password";
import { makeThrottle } from "@/application/auth/throttle";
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
import { PrismaAuthAttemptRepository } from "@/infrastructure/db/repositories/prisma-auth-attempt.repository";
import { PrismaPasswordResetRepository } from "@/infrastructure/db/repositories/prisma-password-reset.repository";
import { NodemailerMailer } from "@/infrastructure/mail/nodemailer-mailer";
import { PrismaAnalysisRepository } from "@/infrastructure/db/repositories/prisma-analysis.repository";
import { PrismaRequestRepository } from "@/infrastructure/db/repositories/prisma-request.repository";
import { PrismaReplyDraftRepository } from "@/infrastructure/db/repositories/prisma-reply-draft.repository";
import { PrismaUserRepository } from "@/infrastructure/db/repositories/prisma-user.repository";
import { PgBossQueue } from "@/infrastructure/queue/pg-boss-queue";

// Modelos por defecto (gratuitos, verificados en la documentación oficial).
// Se pueden cambiar con GEMINI_MODEL / GROQ_MODEL sin tocar el código.
const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";
const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";

const env = getEnv();

const users = new PrismaUserRepository();
const requests = new PrismaRequestRepository();
const replyDrafts = new PrismaReplyDraftRepository();
const analysis = new PrismaAnalysisRepository();
const hasher = new BcryptHasher();
const queue = new PgBossQueue();
const passwordResets = new PrismaPasswordResetRepository();
const secureTokens = new CryptoTokens();
const mailer = new NodemailerMailer();
// Límite de intentos compartido por el login y la recuperación de contraseña.
const throttle = makeThrottle({ attempts: new PrismaAuthAttemptRepository(), tokens: secureTokens });

// Proveedores disponibles: solo existen los que tienen clave en .env.
const available: Record<string, AiProvider | undefined> = {
  gemini: env.GEMINI_API_KEY
    ? new GeminiProvider(env.GEMINI_API_KEY, env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL)
    : undefined,
  groq: env.GROQ_API_KEY
    ? new GroqProvider(env.GROQ_API_KEY, env.GROQ_MODEL || DEFAULT_GROQ_MODEL)
    : undefined,
};

// El ORDEN importa: el primero es el principal, los siguientes son respaldo.
// Se define con AI_PROVIDER_ORDER (por defecto "gemini,groq"). Los nombres
// desconocidos y los proveedores sin clave se ignoran; los repetidos se quitan.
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
  // Acceso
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
  // Solicitudes
  createRequest: makeCreateRequest({ requests, queue }),
  listRequests: makeListRequests({ requests }),
  getRequest: makeGetRequest({ requests }),
  changeRequest: makeChangeRequest({ requests, users }),
  getAssignableAgents: makeGetAssignableAgents({ users }),
  addComment: makeAddComment({ requests }),
  editRequest: makeEditRequest({ requests }),
  deleteRequest: makeDeleteRequest({ requests }),
  rateSatisfaction: makeRateSatisfaction({ requests }),
  // IA y trabajos en segundo plano
  analyzeRequest: makeAnalyzeRequest({ analysis, generate: generateAnalysis }),
  retryAnalysis: makeRetryAnalysis({ requests, analysis, queue }),
  generateReply: makeGenerateReply({ requests, generate: generateAiReply, drafts: replyDrafts }),
  summarizeContext: makeSummarizeRequestContext({ requests, summarize: summarizeAiContext }),
  getActiveReplyDraft: makeGetActiveReplyDraft({ requests, drafts: replyDrafts }),
  discardReplyDraft: makeDiscardReplyDraft({ requests, drafts: replyDrafts }),
  publishReplyDraft: makePublishReplyDraft({ requests, drafts: replyDrafts }),
  // Lo usa el worker para el barrido (no hay actor: es el sistema)
  requeueStaleAnalyses: (olderThan: Date) => analysis.requeueStale(olderThan),
  aiProviders: providers,
  aiProviderNames: providers.map((provider) => provider.name),
  // Para el diagnóstico (npm run ai:check)
  getAnalysisCatalog: () => analysis.getCatalog(),
};
