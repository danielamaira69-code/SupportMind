"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Loader2 } from "lucide-react";

type Field = { name: string; label: string; type: string; autoComplete: string };

type Props = {
  title: string;
  subtitle: string;
  fields: Field[];
  submitLabel: string;
  // La acción llega por props: esta capa no importa nada de "app/".
  action: (previous: string | undefined, formData: FormData) => Promise<string | undefined>;
  footerText: string;
  footerLinkLabel: string;
  footerHref: string;
};

export function AuthForm(props: Props) {
  // "error" es lo que devuelve la acción; "pending" indica envío en curso.
  const [error, formAction, pending] = useActionState(props.action, undefined);

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-12">
      <div className="rounded-[var(--radius-card)] border border-beige-200 bg-ivory-50 p-8 shadow-[var(--shadow-card)]">
        <h1 className="text-2xl font-semibold">{props.title}</h1>
        <p className="mt-1 text-sm text-cocoa-600">{props.subtitle}</p>

        <form action={formAction} className="mt-6 flex flex-col gap-4">
          {props.fields.map((f) => (
            <label key={f.name} className="flex flex-col gap-1 text-sm font-medium text-cocoa-800">
              {f.label}
              <input
                name={f.name}
                type={f.type}
                autoComplete={f.autoComplete}
                required
                className="rounded-lg border border-beige-300 bg-white px-3 py-2 text-cocoa-900"
              />
            </label>
          ))}

          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="flex items-center justify-center gap-2 rounded-lg bg-cocoa-800 px-4 py-2.5 font-medium text-ivory-50 transition hover:bg-cocoa-700 disabled:opacity-60"
          >
            {pending && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
            {props.submitLabel}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-cocoa-600">
          {props.footerText}{" "}
          <Link href={props.footerHref} className="font-medium text-latte-500 underline">
            {props.footerLinkLabel}
          </Link>
        </p>
      </div>
    </main>
  );
}