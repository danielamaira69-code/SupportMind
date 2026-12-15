import { AuthForm } from "@/presentation/components/features/auth/auth-form";
import { AuthNotice } from "@/presentation/components/features/auth/auth-notice";
import { forgotPasswordAction } from "./actions";

// Lee la URL (?sent=1): se renderiza en cada petición.
export const instant = false;

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ForgotPasswordPage({ searchParams }: Props) {
  const { sent } = await searchParams;

  if (sent === "1") {
    return (
      <AuthNotice
        title="Revisa tu correo"
        message="Si ese correo está registrado, te enviamos un enlace para restablecer tu contraseña. El enlace vence en 30 minutos."
        linkHref="/login"
        linkLabel="Volver a iniciar sesión"
      />
    );
  }

  return (
    <AuthForm
      title="Recuperar contraseña"
      subtitle="Te enviaremos un enlace para crear una nueva"
      fields={[{ name: "email", label: "Correo", type: "email", autoComplete: "email" }]}
      submitLabel="Enviar enlace"
      action={forgotPasswordAction}
      footerText="¿Ya la recordaste?"
      footerLinkLabel="Iniciar sesión"
      footerHref="/login"
    />
  );
}
