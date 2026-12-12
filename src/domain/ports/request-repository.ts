import type { RequestDetail, RequestSummary } from "@/domain/entities/request";
import type { RequestScope } from "@/domain/rules/request-access";

export interface NewRequest {
  title: string;
  description: string;
  customerId: string;
}

export interface RequestRepository {
  create(data: NewRequest): Promise<{ id: string }>;
  list(scope: RequestScope): Promise<RequestSummary[]>;
  findById(
    id: string,
    options: { includeInternalComments: boolean },
  ): Promise<RequestDetail | null>;
}