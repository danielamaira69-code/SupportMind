import type { AuthAttemptKind } from "@/domain/enums/auth";

// Los identificadores llegan ya "hasheados" (HMAC): este puerto nunca ve
// correos ni IPs en claro.
export interface AuthAttemptRepository {
  record(kind: AuthAttemptKind, identifiers: string[]): Promise<void>;
  countSince(kind: AuthAttemptKind, identifier: string, since: Date): Promise<number>;
  clear(kind: AuthAttemptKind, identifier: string): Promise<void>;
}
