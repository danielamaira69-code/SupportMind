//conexion de prisma con el contenedor de bycrypt 
import { makeAuthenticateUser } from "@/application/auth/authenticate-user";
import { makeRegisterClient } from "@/application/auth/register-client";
import { BcryptHasher } from "@/infrastructure/auth/bcrypt-hasher";
import { PrismaUserRepository } from "@/infrastructure/db/repositories/prisma-user.repository";

const users = new PrismaUserRepository();
const hasher = new BcryptHasher();

export const container = {
  authenticateUser: makeAuthenticateUser({ users, hasher }),
  registerClient: makeRegisterClient({ users, hasher }),
};