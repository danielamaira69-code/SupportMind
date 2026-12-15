# Etapa 2b — Seguridad de acceso

## Qué incorpora

- **Recuperación de contraseña**: pantallas `/forgot-password` y `/reset-password`, enlace por correo (Mailpit en local), de **un solo uso**, que **vence a los 30 minutos**. Solo se guarda el **hash (sha256)** del token. Pedir un enlace nuevo anula el anterior.
- **Sin pistas**: la respuesta de "olvidé mi contraseña" es idéntica exista o no el correo, esté o no bloqueado. El envío no se espera, para que el tiempo de respuesta tampoco delate la cuenta.
- **Límite de intentos** (tabla `AuthAttempt`; correo e IP se guardan como HMAC, nunca en claro):
  - Login: 5 fallos por correo y 30 por IP cada 15 minutos. Un login correcto borra los fallos de esa cuenta. Un correo inexistente también cuenta.
  - Recuperación: 3 solicitudes por correo y 10 por IP cada hora (se ignoran en silencio).
- El límite del login vive **dentro de `authenticateUser`** (que llama `authorize` de Auth.js), así que `/api/auth/callback/credentials` tampoco lo evita. El formulario solo hace una consulta de lectura para mostrar "Demasiados intentos".
- Cambiar la contraseña consume el token y actualiza la clave en **una transacción**; dos clics no reutilizan el enlace.

## Dónde está cada pieza

| Pieza | Archivo |
|---|---|
| Regla pura del límite y duración del enlace | `src/domain/rules/auth-throttle.ts` |
| Puertos (repos, tokens, correo) | `src/domain/ports/{auth-attempt-repository,password-reset-repository,secure-tokens,mailer}.ts` |
| Caso de uso: pedir enlace | `src/application/auth/request-password-reset.ts` |
| Caso de uso: validar enlace / cambiar clave | `src/application/auth/{check-reset-token,reset-password}.ts` |
| Login con límite | `src/application/auth/{authenticate-user,throttle,check-login-throttle}.ts` |
| Texto del correo | `src/application/auth/password-reset-email.ts` |
| Prisma (transacciones) | `src/infrastructure/db/repositories/prisma-{password-reset,auth-attempt}.repository.ts` |
| Token aleatorio, sha256, HMAC | `src/infrastructure/auth/crypto-tokens.ts` |
| IP del cliente | `src/infrastructure/auth/client-ip.ts` |
| Envío SMTP | `src/infrastructure/mail/nodemailer-mailer.ts` |
| Cableado | `src/infrastructure/container.ts`, `src/infrastructure/auth/auth.ts` |
| Pantallas | `src/app/(public)/{forgot-password,reset-password,login}/` |

## Cambio de base de datos

Nuevos: modelos `PasswordResetToken` y `AuthAttempt`, enum `AuthAttemptKind`. Tras aplicar los archivos, detén `npm run dev` y el worker y ejecuta:

```powershell
npx prisma migrate dev --name seguridad_acceso
npx prisma generate
```

No uses `migrate reset`. `.env.example` añade `SMTP_USER` y `SMTP_PASSWORD` (opcionales; vacíos en local).

## Prueba manual

1. `docker compose up -d`, `npm run dev`.
2. En `/login` pulsa "¿Olvidaste tu contraseña?", escribe un correo registrado → mensaje genérico. Abre Mailpit (http://localhost:8025) y usa el enlace.
3. Cambia la contraseña → vuelves a `/login` con aviso. Reutilizar el mismo enlace debe decir "no válido".
4. Repite con un correo que NO existe: la pantalla debe ser idéntica y Mailpit no recibe nada.
5. Pide dos enlaces seguidos: solo funciona el último.
6. Falla el login 5 veces con el mismo correo: aparece "Demasiados intentos" y ni la clave correcta entra hasta pasados 15 minutos.

Para desbloquear al instante en local (por ejemplo antes de la demo):

```powershell
docker exec supportmind-postgres psql -U supportmind -d supportmind -c 'DELETE FROM "AuthAttempt";'
```

## Riesgos aceptados

- Las sesiones JWT ya abiertas siguen vigentes tras cambiar la contraseña (no hay almacén de sesiones para revocarlas).
- Sin un proxy de confianza delante, la cabecera `X-Forwarded-For` puede falsearse; el límite por correo sigue protegiendo cada cuenta. Todas las peticiones sin cabecera comparten la IP `unknown`.
- Bloquear por correo permite que un tercero bloquee temporalmente a una persona concreta (15 min). Se acepta frente a la fuerza bruta.
- El login con un correo inexistente responde un poco más rápido que con uno existente (bcrypt no se ejecuta). Pendiente de endurecer.
- El conteo es "leer y luego escribir": en ráfagas muy simultáneas puede permitir un intento de más.
