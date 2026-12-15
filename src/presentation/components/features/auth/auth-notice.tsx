import Link from "next/link";

// Tarjeta simple de aviso (misma estética que el formulario de acceso).
export function AuthNotice(props: {
  title: string;
  message: string;
  linkHref: string;
  linkLabel: string;
}) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-12">
      <div className="rounded-[var(--radius-card)] border border-beige-200 bg-ivory-50 p-8 shadow-[var(--shadow-card)]">
        <h1 className="text-2xl font-semibold">{props.title}</h1>
        <p role="status" className="mt-3 text-sm text-cocoa-700">
          {props.message}
        </p>
        <Link
          href={props.linkHref}
          className="mt-6 inline-block text-sm font-medium text-latte-500 underline"
        >
          {props.linkLabel}
        </Link>
      </div>
    </main>
  );
}
