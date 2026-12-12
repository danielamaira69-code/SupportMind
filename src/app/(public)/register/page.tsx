import { AuthForm } from "@/presentation/components/features/auth/auth-form";
import { registerAction } from "./actions";

export default function RegisterPage() {
  return (
    <AuthForm
      title="Crear cuenta"
      subtitle="Registra tus solicitudes y sigue su avance"
      fields={[
        { name: "name", label: "Nombre", type: "text", autoComplete: "name" },
        { name: "email", label: "Correo", type: "email", autoComplete: "email" },
        { name: "password", label: "Contraseña (mín. 8)", type: "password", autoComplete: "new-password" },
      ]}
      submitLabel="Crear cuenta"
      action={registerAction}
      footerText="¿Ya tienes cuenta?"
      footerLinkLabel="Inicia sesión"
      footerHref="/login"
    />
  );
}