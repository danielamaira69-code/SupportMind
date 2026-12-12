// Se ejecuta FUERA de Next.js: hay que cargar el .env a mano, y primero.
import "dotenv/config";
import { prisma } from "@/infrastructure/db/client";

// Datos iniciales. Están separados de la lógica para poder editarlos
// sin tocar el código que los inserta.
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
  // upsert = "crea si no existe; si existe, no hagas nada".
  // Esto hace el seed IDEMPOTENTE: se puede ejecutar 10 veces
  // y el resultado es el mismo, sin duplicados ni errores.
  // Funciona porque "name" es @unique en el esquema.
  for (const name of DEPARTMENTS) {
    await prisma.department.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }

  for (const name of CATEGORIES) {
    await prisma.category.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }

  // Contamos desde la base para confirmar lo que realmente quedó guardado.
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
  // Cierra la conexión; sin esto el proceso quedaría colgado.
  .finally(() => prisma.$disconnect());