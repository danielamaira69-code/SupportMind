import { makeAuthenticateUser } from "@/application/auth/authenticate-user";
import { makeRegisterClient } from "@/application/auth/register-client";
import { makeChangeRequest } from "@/application/requests/change-request";
import { makeCreateRequest } from "@/application/requests/create-request";
import { makeGetAssignableAgents } from "@/application/requests/get-assignable-agents";
import { makeGetRequest } from "@/application/requests/get-request";
import { makeListRequests } from "@/application/requests/list-requests";
import { BcryptHasher } from "@/infrastructure/auth/bcrypt-hasher";
import { PrismaRequestRepository } from "@/infrastructure/db/repositories/prisma-request.repository";
import { PrismaUserRepository } from "@/infrastructure/db/repositories/prisma-user.repository";
import { makeAddComment } from "@/application/requests/add-comment";

const users = new PrismaUserRepository();
const requests = new PrismaRequestRepository();
const hasher = new BcryptHasher();

export const container = {
  // Acceso
  authenticateUser: makeAuthenticateUser({ users, hasher }),
  registerClient: makeRegisterClient({ users, hasher }),
  // Solicitudes
  createRequest: makeCreateRequest({ requests }),
  listRequests: makeListRequests({ requests }),
  getRequest: makeGetRequest({ requests }),
  changeRequest: makeChangeRequest({ requests, users }),
  getAssignableAgents: makeGetAssignableAgents({ users }),
  addComment: makeAddComment({ requests })
};