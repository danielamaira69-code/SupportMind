// Se ejecuta FUERA de Next.js: hay que cargar el .env a mano, y primero.
import "dotenv/config";
import { prisma } from "@/infrastructure/db/client";
import { BcryptHasher } from "@/infrastructure/auth/bcrypt-hasher";

const DEPARTMENTS = [
  "Atención al cliente",
  "Logística",
  "Facturación",
  "Soporte técnico",
  "Ventas",
];

const CATEGORIES = [
  "Entrega",
  "Facturación",
  "Producto defectuoso",
  "Devoluciones",
  "Cuenta y acceso",
  "Consulta general",
];

async function main() {
  // upsert = "crea si no existe": el seed se puede repetir sin duplicar nada.
  for (const name of DEPARTMENTS) {
    await prisma.department.upsert({ where: { name }, update: {}, create: { name } });
  }
  for (const name of CATEGORIES) {
    await prisma.category.upsert({ where: { name }, update: {}, create: { name } });
  }

  // Administrador inicial: solo si las variables existen en .env.
  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (adminEmail && adminPassword) {
    await prisma.user.upsert({
      where: { email: adminEmail },
      update: {}, // si ya existe, no se toca ni se resetea su clave
      create: {
        name: "Administrador",
        email: adminEmail,
        passwordHash: await new BcryptHasher().hash(adminPassword),
        role: "ADMIN",
      },
    });
    console.log(`Administrador listo: ${adminEmail}`);
  } else {
    console.log("Sin administrador: faltan SEED_ADMIN_EMAIL o SEED_ADMIN_PASSWORD en .env");
  }

  const [departments, categories] = await Promise.all([
    prisma.department.count(),
    prisma.category.count(),
  ]);
  console.log(`Seed listo: ${departments} departamentos, ${categories} categorías.`);
}

main()
  .catch((error) => {
    console.error("Fallo en el seed:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());