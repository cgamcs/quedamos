# quedamos

Encuentra la mejor fecha para ver a tus amigos: cada quien marca sus horas, la app propone las 5 mejores y avisa a todos cuando se confirma. Reescritura de *horarioEscolar*.

**Stack:** Next.js 16 (App Router) · TypeScript 7 · Neon Postgres · Drizzle ORM · Better Auth · Tailwind CSS 4 · Sonner · Nodemailer.

## Arrancar en local

```bash
npm install
cp .env.example .env        # y llena las variables (abajo)
npm run db:migrate          # crea las 14 tablas en tu rama de Neon
npm run dev                 # http://localhost:3000
```

Para probar sin correo real: deja `GMAIL_USER` vacío (los correos salen en la consola del servidor) y pon `REQUIRE_EMAIL_VERIFICATION="false"`.

## Variables de entorno

| Variable | De dónde sale |
| --- | --- |
| `DATABASE_URL` | Neon → tu proyecto → **Connect** → cadena *pooled* |
| `DATABASE_URL_UNPOOLED` | Igual, pero la cadena directa (sin `-pooler`); la usan las migraciones |
| `BETTER_AUTH_SECRET` | `openssl rand -base64 32` |
| `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` en local; tu dominio en producción |
| `GMAIL_USER`, `GMAIL_APP_PASSWORD` | El Gmail de la app: activa la verificación en 2 pasos y crea una **contraseña de aplicación** (16 caracteres). Límite: 500 destinatarios al día |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google Cloud (ver abajo). Sin ellas no aparece "Continuar con Google" ni la conexión con Google Calendar |

## Google (inicio de sesión + Google Calendar)

1. En [Google Cloud Console](https://console.cloud.google.com/) crea un proyecto con el Gmail de la app.
2. **APIs y servicios → Biblioteca**: habilita *Google Calendar API*.
3. **Pantalla de consentimiento OAuth**: tipo *Externo*; agrega los permisos `.../auth/calendar.freebusy` y `.../auth/calendar.calendarlist.readonly` (este último solo lee los nombres de tus calendarios, para tomar en cuenta todos y no solo el principal); en **Usuarios de prueba** agrega los correos de tus amigos (en modo prueba solo ellos pueden entrar).
4. **Credenciales → Crear ID de cliente OAuth → Aplicación web**, con URI de redirección `http://localhost:3000/api/auth/callback/google` (y la de producción).
5. Copia el ID y el secreto a `.env`.

La app solo pide ocupado/libre (`calendar.freebusy`): nunca ve títulos ni detalles de eventos. Para abrirla a cualquier persona, Google pide verificar la app (política de privacidad + dominio propio verificado).

## Arquitectura

Feature-based. Cada dominio vive completo en `src/features/<feature>` y se importa desde fuera solo por su `index.ts` (servidor) o `client.ts` (componentes cliente). ESLint marca error si alguien se salta esa regla o si `shared/` importa una feature.

```
src/
├─ app/            rutas: (public)/entrar, registro, invitacion · (app)/grupos, planes, calendario, buzon, ajustes · api/
├─ features/
│  ├─ auth/          Better Auth, sesión, formularios
│  ├─ groups/        grupos, invitaciones por enlace y por correo
│  ├─ plans/         planes con franjas, top 5, confirmar, .ics
│  ├─ availability/  cuadrícula (pincel, arrastre, teclado) y guardado en lote
│  ├─ ranking/       algoritmo puro + pruebas (npm test)
│  ├─ calendar/      bloques ocupados que se repiten + Google free/busy
│  └─ notifications/ buzón, notify(), stream SSE en tiempo real
├─ shared/         ui/ (Button, Dialog…), lib/ (fechas con zona IANA, correo, env)
├─ db/             cliente (Neon WebSocket o pg local), schema, migraciones
└─ proxy.ts        redirección rápida si no hay cookie de sesión
```

## Scripts

`npm run dev` · `npm run build` · `npm test` · `npm run lint` · `npm run typecheck` · `npm run db:generate` (tras cambiar un `schema.ts`) · `npm run db:migrate` · `npm run db:studio`

## Desplegar en Vercel

1. Sube el repo a GitHub e impórtalo en Vercel.
2. Copia las variables de entorno (con `BETTER_AUTH_URL` y `NEXT_PUBLIC_APP_URL` = tu dominio).
3. Corre `npm run db:migrate` contra la rama `main` de Neon.
4. Agrega `https://tu-dominio/api/auth/callback/google` como URI de redirección en Google Cloud.

El buzón usa Server-Sent Events: la conexión se cierra a los 270 s (antes del límite de 300 s de Vercel Hobby) y el navegador reconecta solo.
