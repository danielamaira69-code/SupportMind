import type { Role } from "@/domain/enums/role";

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  isActive: boolean;
}

export interface NewUser {
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
}

export interface AgentSummary {
  id: string;
  name: string;
}

export interface UserRepository {
  findByEmail(email: string): Promise<UserRecord | null>;
  create(data: NewUser): Promise<UserRecord>;
  // Devuelve el agente solo si existe, es AGENT y está activo.
  findActiveAgent(id: string): Promise<AgentSummary | null>;
  listActiveAgents(): Promise<AgentSummary[]>;
}