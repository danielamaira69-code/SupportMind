# Etapa 5 — Borradores de respuesta asistidos por IA

## Qué incorpora

- Cada generación crea un registro `ReplyDraft` independiente; no reemplaza borradores anteriores.
- El contexto de la IA incluye hasta tres borradores anteriores de la misma solicitud para reducir respuestas repetitivas. Se tratan como datos, no como instrucciones.
- El borrador conserva proveedor, modelo, latencia y uso de respaldo.
- El personal puede editar el texto antes de publicarlo.
- La publicación es una aprobación humana explícita. Una transacción cambia el borrador a `PUBLISHED`, guarda el texto editado, crea el comentario `PUBLIC` y registra `REPLY_PUBLISHED` en el historial.
- Una publicación concurrente o un segundo clic no duplica el comentario: el borrador solo puede reclamarse una vez mientras está en `DRAFT`.
- La acción vuelve a comprobar rol, acceso a la solicitud y estado del borrador en el servidor.

## Cambio de base de datos

Se agregó el modelo `ReplyDraft`, el enum `ReplyDraftStatus` y la acción de historial `REPLY_PUBLISHED` en `prisma/schema.prisma`.

Después de aplicar los archivos, detener el servidor y el worker y ejecutar desde la raíz del proyecto:

```powershell
npx prisma migrate dev --name borradores_respuesta_ia
npx prisma generate
```

No ejecutar `migrate reset`: esta etapa no requiere borrar datos.

## Validaciones locales

```powershell
npx tsc --noEmit
npm run lint
```

Prueba manual: iniciar sesión como ADMIN o AGENT, abrir una solicitud visible, generar dos borradores en momentos distintos, comprobar que cada generación produce un texto editable, modificarlo y pulsar **Aprobar y publicar respuesta**. Verificar que aparece una sola vez como comentario público y que el historial registra la publicación. Entrar como CLIENT y confirmar que solo ve el comentario público, nunca el borrador ni sus metadatos.
