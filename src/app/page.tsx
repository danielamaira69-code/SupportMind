import { Brain } from "lucide-react";

// Datos separados del marcado: una lista de muestras de color.
// Para añadir una más, basta con agregar un elemento aquí.
const swatches = [
  { name: "ivory-50", className: "bg-ivory-50" },
  { name: "ivory-200", className: "bg-ivory-200" },
  { name: "beige-200", className: "bg-beige-200" },
  { name: "latte-400", className: "bg-latte-400" },
  { name: "cocoa-700", className: "bg-cocoa-700" },
  { name: "cocoa-900", className: "bg-cocoa-900" },
];
// Las clases se escriben completas (no se construyen con texto dinámico)
// porque Tailwind solo genera las que encuentra escritas literalmente.

// Sin "use client": es un Server Component. Se renderiza en el servidor
// y no envía JavaScript innecesario al navegador.
export default function HomePage() {
  return (
    // mx-auto centra horizontalmente; max-w-3xl limita el ancho; flex-col apila hijos.
    <main className="mx-auto flex max-w-3xl flex-col gap-8 px-6 py-20">
      <header className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-cocoa-800 text-ivory-50">
          {/* aria-hidden: el icono es decorativo, el lector de pantalla lo ignora */}
          <Brain size={22} aria-hidden="true" />
        </span>
        <h1 className="text-3xl font-semibold">SupportMind</h1>
      </header>

      {/* Los valores entre corchetes usan los tokens definidos en globals.css */}
      <section className="rounded-[var(--radius-card)] border border-beige-200 bg-ivory-50 p-6 shadow-[var(--shadow-card)]">
        <h2 className="text-xl font-semibold">Etapa 0: entorno listo</h2>
        <p className="mt-2 text-cocoa-600">
          Si ves esta tarjeta en tonos marfil y café, con tipografía serif en los
          títulos, la identidad visual está configurada correctamente.
        </p>

        <ul className="mt-6 grid grid-cols-3 gap-3 sm:grid-cols-6">
          {/* map recorre la lista y genera un <li> por cada muestra.
              "key" ayuda a React a identificar cada elemento al re-renderizar. */}
          {swatches.map((s) => (
            <li key={s.name} className="text-center text-xs text-cocoa-600">
              <div className={`h-12 rounded-lg border border-beige-200 ${s.className}`} />
              <span className="mt-1 block">{s.name}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
