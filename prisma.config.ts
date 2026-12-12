import "dotenv/config"; // Carga el .env en process.env
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma", // Dónde está el esquema
  datasource: {
    url: env("DATABASE_URL"), // La URL sale del .env
  },
});