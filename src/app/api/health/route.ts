import { NextResponse } from "next/server";
import { getEnv } from "@/infrastructure/config/env";
// "@/" es un alias configurado en tsconfig.json que apunta a la carpeta src/.

// En el App Router, exportar una función llamada GET define la respuesta
// a las peticiones GET de esta ruta: /api/health
export function GET() {
  try {
    // Si alguna variable es inválida, getEnv() lanza un error y pasamos al catch.
    getEnv();
    return NextResponse.json({
      status: "ok",
      service: "supportmind",
      timestamp: new Date().toISOString(),
    });
   } catch (error) {
    // El detalle queda solo en la terminal del servidor, no en la respuesta HTTP.
    console.error("[health] Error de configuración:", error);
    return NextResponse.json(
      { status: "error", message: "Configuración inválida" },
      { status: 503 },
    );
    }
}