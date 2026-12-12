import { AuthForm } from "@/presentation/components/features/auth/auth-form";
import { loginAction } from "./actions";

export default function LoginPage() {
  return (
    <AuthForm
      title="Iniciar sesión"
      subtitle="Accede a tu espacio de SupportMind"
      fields={[
        { name: "email", label: "Correo", type: "email", autoComplete: "email" },
        { name: "password", label: "Contraseña", type: "password", autoComplete: "current-password" },
      ]}
      submitLabel="Entrar"
      action={loginAction}
      footerText="¿Aún no tienes cuenta?"
      footerLinkLabel="Regístrate"
      footerHref="/register"
    />
  );
}