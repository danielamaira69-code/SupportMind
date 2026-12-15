import type { Metadata } from "next";
import { container } from "@/infrastructure/container";
import { AuthForm } from "@/presentation/components/features/auth/auth-form";
import { AuthNotice } from "@/presentation/components/features/auth/auth-notice";
import { resetPasswordAction } from "./actions";

// La URL lleva un token secreto: no se indexa ni se envía como "referrer".
export const metadata: Metadata = { robots: { index: false }, referrer: "no-referrer" };

// Lee el token de la URL: se renderiza en cada petición.
export const instant = false;

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ResetPasswordPage({ searchParams }: Props) {
  const { token } = await searchParams;
  const tokenValue = typeof token === "string" ? token : "";

  // Se comprueba en el servidor antes de mostrar el formulario.
  if (!(await container.checkResetToken(tokenValue))) {
    return (
      <AuthNotice
        title="Enlace no válido"
        message="Este enlace no es válido o ya venció. Solicita uno nuevo."
        linkHref="/forgot-password"
        linkLabel="Solicitar un nuevo enlace"
      />
    );
  }

  return (
    <AuthForm
      title="Nueva contraseña"
      subtitle="Elige una contraseña de al menos 8 caracteres"
      fields={[
        { name: "token", label: "", type: "hidden", autoComplete: "off", value: tokenValue },
        { name: "password", label: "Nueva contraseña", type: "password", autoComplete: "new-password" },
        {
          name: "confirmPassword",
          label: "Repite la contraseña",
          type: "password",
          autoComplete: "new-password",
        },
      ]}
      submitLabel="Guardar contraseña"
      action={resetPasswordAction}
      footerText="¿Recordaste tu contraseña?"
      footerLinkLabel="Iniciar sesión"
      footerHref="/login"
    />
  );
}
