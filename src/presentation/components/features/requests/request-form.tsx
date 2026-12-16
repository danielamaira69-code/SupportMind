"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";

type Props = {
  action: (previous: string | undefined, formData: FormData) => Promise<string | undefined>;
};

const FIELD =
  "rounded-lg border border-beige-300 bg-white px-3 py-2 text-cocoa-900";

export function RequestForm({ action }: Props) {
  const [error, formAction, pending] = useActionState(action, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm font-medium text-cocoa-800">
        Asunto
        <input name="title" required minLength={5} maxLength={120} className={FIELD} />
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-cocoa-800">
        Describe tu solicitud
        <textarea
          name="description"
          required
          minLength={10}
          maxLength={5000}
          rows={7}
          className={FIELD}
        />
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-cocoa-800">
        Evidencia adjunta (opcional · PDF, PNG, JPEG o WEBP · máx. 5 MB por archivo)
        <input
          type="file"
          name="attachments"
          accept="application/pdf,image/png,image/jpeg,image/webp"
          multiple
          className="rounded-lg border border-beige-300 bg-white px-3 py-2 text-xs text-cocoa-800 file:mr-3 file:rounded-md file:border-0 file:bg-cocoa-800 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-ivory-50 hover:file:bg-cocoa-700"
        />
        <span className="text-xs font-normal text-cocoa-600">
          Si subes un PDF, se extrae un resumen de su texto automáticamente para optimizar el análisis de IA.
        </span>
      </label>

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
        Enviar solicitud
      </button>
    </form>
  );
}