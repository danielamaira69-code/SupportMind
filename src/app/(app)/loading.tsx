// Next.js muestra este componente mientras la página real termina de cargar.
// El nombre "loading.tsx" es obligatorio: así lo reconoce el framework.
//
// Reglas de la documentación para este tipo de pantalla:
//  - Debe ser determinista: sin Math.random() ni Date.now().
//  - No debe incluir {children}.
export default function AppLoading() {
  return (
    // aria-busy le indica a los lectores de pantalla que el contenido está cargando.
    <main className="mx-auto max-w-3xl px-6 py-16" aria-busy="true" aria-live="polite">
      {/* Tres rectángulos que imitan la forma de la página (título, subtítulo, tarjeta).
          animate-pulse los hace parpadear suavemente. */}
      <div className="h-8 w-2/3 animate-pulse rounded-lg bg-beige-200" />
      <div className="mt-4 h-4 w-1/3 animate-pulse rounded bg-beige-100" />
      <div className="mt-10 h-40 animate-pulse rounded-[var(--radius-card)] bg-ivory-200" />

      {/* sr-only = visible solo para lectores de pantalla. */}
      <span className="sr-only">Cargando…</span>
    </main>
  );
}