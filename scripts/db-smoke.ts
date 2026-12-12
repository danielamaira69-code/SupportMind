// Se ejecuta FUERA de Next.js, así que nadie carga el .env por nosotros.
// Esta línea va PRIMERA: los imports se evalúan en orden.
import "dotenv/config";
import { prisma } from "@/infrastructure/db/client";

async function main() {
  console.log("Conectando a la base de datos...");

  // upsert = "crea si no existe". Así el script se puede repetir sin fallar.
  const created = await prisma.category.upsert({
    where: { name: "prueba-smoke" },
    update: {},
    create: { name: "prueba-smoke" },
  });
  console.log("Creada/encontrada:", created);

  const total = await prisma.category.count();
  console.log("Categorías en la base:", total);

  await prisma.category.delete({ where: { name: "prueba-smoke" } });
  console.log("Limpieza hecha. La cadena completa funciona.");
}

main()
  .catch((error) => {
    console.error("Fallo en la prueba:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());