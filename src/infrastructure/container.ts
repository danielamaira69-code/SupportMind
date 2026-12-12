import { makeAuthenticateUser } from "@/application/auth/authenticate-user";
import { makeRegisterClient } from "@/application/auth/register-client";
import { makeCreateRequest } from "@/application/requests/create-request";
import { makeGetRequest } from "@/application/requests/get-request";
import { makeListRequests } from "@/application/requests/list-requests";
import { BcryptHasher } from "@/infrastructure/auth/bcrypt-hasher";
import { PrismaRequestRepository } from "@/infrastructure/db/repositories/prisma-request.repository";
import { PrismaUserRepository } from "@/infrastructure/db/repositories/prisma-user.repository";

// Implementaciones concretas (el único lugar donde se eligen).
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
};