-- Etapa 4: análisis de IA
CREATE TYPE "Sentiment" AS ENUM ('POSITIVE', 'NEUTRAL', 'NEGATIVE');

CREATE TABLE "AiAnalysis" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "latencyMs" INTEGER NOT NULL,
    "fallbackUsed" BOOLEAN NOT NULL DEFAULT false,
    "category" TEXT NOT NULL,
    "intent" TEXT NOT NULL,
    "sentiment" "Sentiment" NOT NULL,
    "priority" "Priority" NOT NULL,
    "department" TEXT NOT NULL,
    "keywords" TEXT[],
    "summary" TEXT NOT NULL,
    "recommendation" TEXT NOT NULL,
    "rawResponse" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "requestId" TEXT NOT NULL,

    CONSTRAINT "AiAnalysis_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "SupportRequest_aiStatus_updatedAt_idx"
ON "SupportRequest"("aiStatus", "updatedAt");

CREATE INDEX "AiAnalysis_requestId_createdAt_idx"
ON "AiAnalysis"("requestId", "createdAt");

ALTER TABLE "AiAnalysis"
ADD CONSTRAINT "AiAnalysis_requestId_fkey"
FOREIGN KEY ("requestId") REFERENCES "SupportRequest"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
