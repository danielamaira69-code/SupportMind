import type { RequestDetail } from "@/domain/entities/request";
import { AiAnalysisCard } from "@/presentation/components/features/requests/ai-analysis-card";
import { retryAnalysisAction } from "./actions";

// Solo el personal recibe "request.ai" (la consulta lo deja en null para los
// clientes), así que para un cliente este panel no pinta nada.
export function AiPanel({ request }: { request: RequestDetail }) {
  if (!request.ai) return null;
  return <AiAnalysisCard ai={request.ai} retryAction={retryAnalysisAction.bind(null, request.id)} />;
}
