import { AuthForm } from "@/presentation/components/features/auth/auth-form";
import { loginAction } from "./actions";

// Lee la URL (?reset=1 tras cambiar la contraseña): se renderiza en cada petición.
export const instant = false;

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function LoginPage({ searchParams }: Props) {
  const { reset } = await searchParams;

  return (
    <AuthForm
      title="Iniciar sesión"
      subtitle="Accede a tu espacio de SupportMind"
      notice={reset === "1" ? "Contraseña actualizada. Ya puedes iniciar sesión." : undefined}
      fields={[
        { name: "email", label: "Correo", type: "email", autoComplete: "email" },
        { name: "password", label: "Contraseña", type: "password", autoComplete: "current-password" },
      ]}
      extraLink={{ href: "/forgot-password", label: "¿Olvidaste tu contraseña?" }}
      submitLabel="Entrar"
      action={loginAction}
      footerText="¿Aún no tienes cuenta?"
      footerLinkLabel="Regístrate"
      footerHref="/register"
    />
  );
}
