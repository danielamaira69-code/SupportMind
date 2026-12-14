// Puerto de la cola de trabajos asíncronos. La implementación (pg-boss)
// vive en infraestructura; el negocio solo sabe que puede "encolar".
export interface JobQueue {
  enqueueAnalysis(requestId: string): Promise<void>;
}
