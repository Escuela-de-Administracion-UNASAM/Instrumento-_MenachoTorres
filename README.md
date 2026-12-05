# INSTRUMENTO DE TESIS

Herramienta digital inteligente para la creación y validación de instrumentos científicos.
Desarrollado por Menacho Torres Zaida.

```
Navegador ──> API de Next.js (rutas y Server Actions) ──> Webhooks de n8n ──> OpenAI / Data Tables
```

El navegador nunca llama a n8n. Cada webhook exige el encabezado secreto `x-webhook-secret`.

## Cómo usar la aplicación (primera vez)

1. Abre la aplicación: entra directo a **Mis proyectos**, sin cuenta. Tus proyectos quedan ligados a ese navegador; si borras sus cookies, pierdes el acceso.
2. En **Mis proyectos**, pulsa **Ver un ejemplo** para explorar un proyecto ficticio, o **Nuevo proyecto**.
3. Sigue los pasos numerados del menú. Cada pantalla explica qué hacer y qué falta; el botón **Completar** lleva al paso pendiente.
4. En **Publicar y resultados**, publica la encuesta y comparte el enlace o el código QR.

## 1. Instalación local

Requiere Node.js 22 o superior.

```bash
npm install
cp .env.example .env.local
npm run dev
```

| Variable | Uso |
|---|---|
| `N8N_BASE_URL` | URL de la instancia de n8n, sin barra final |
| `N8N_WEBHOOK_SECRET` | Mismo valor que la credencial Header Auth de n8n |
| `AUTH_SECRET` | Firma de la sesión, mínimo 32 caracteres (`openssl rand -base64 48`) |
| `REGISTRATION_CODE` | Sin uso mientras la aplicación funcione sin pantalla de acceso |
| `INSECURE_COOKIE` | Solo para probar `npm start` por HTTP local (`1`). No usar en producción |

La aplicación **no** guarda ninguna clave de IA: los créditos o la credencial de OpenAI viven solo en n8n.

### Sin n8n (simulador)

`npm run n8n:sim` levanta en el puerto 5678 un simulador que interpreta los mismos JSON de `/n8n`,
guarda las tablas en `.n8n-sim.json` y **simula la IA** (los ítems salen marcados `[SIMULADO]`).
Usa en `.env.local`: `N8N_BASE_URL=http://localhost:5678` y `N8N_WEBHOOK_SECRET=secreto-local` (o el que definas).
Es solo para desarrollo: no demuestra el comportamiento de un n8n real.

## 2. Configurar n8n Cloud

1. **Importa** (Workflows → Import from File) **una** de estas dos opciones, nunca ambas (repetirían las rutas de webhook):
   - `n8n/todo-en-uno/instrumento-tesis.json`: un solo flujo con todo. La credencial Header Auth se asigna a los 7 nodos Webhook;
     ejecuta el disparador manual `crear-tablas · Ejecutar una vez` y luego activa el flujo.
   - Los 8 archivos de `/n8n`, un flujo por función (pasos siguientes).
2. **Crea las tablas:** abre `IT - crear-tablas` y ejecútalo una vez. Reutiliza las tablas que ya existan con esos nombres.
3. **Credencial Header Auth:** crea una con *Name* = `x-webhook-secret` y *Value* = tu `N8N_WEBHOOK_SECRET`.
   Selecciónala en el nodo **Webhook** de los 7 flujos restantes.
4. **IA:** los nodos **OpenAI** de `generar-preguntas` y `revisar-item` son el nodo propio de n8n. En n8n Cloud pueden usar los
   créditos de la plataforma (credencial *Gateway credits*) o tu propia credencial OpenAI. El modelo (`gpt-4o-mini`) se elige en ese nodo.
5. **Revisa los nodos Data Table:** referencian las tablas por nombre. Si alguno aparece en rojo, vuelve a elegir la tabla.
6. **Activa** (publica) los 7 flujos con webhook.
7. **Privacidad:** en Settings de cada flujo, desactiva o limita el guardado de datos de ejecuciones.
   De lo contrario, respuestas y hashes de contraseña quedan también en el historial de ejecuciones.

Los flujos se generan con `npm run n8n:build` desde `scripts/build-n8n.mjs`.

### Flujos

| Archivo | Ruta del webhook | Acciones |
|---|---|---|
| `0-crear-tablas` | (manual) | crea las 7 tablas |
| `1-auth` | `it-auth` | find, create |
| `2-proyectos` | `it-proyectos` | list, get, create, update, delete, usage |
| `3-generar-preguntas` | `it-generar-preguntas` | generate |
| `4-revisar-item` | `it-revisar-item` | review |
| `5-encuesta` | `it-encuesta` | publish, getByProject, getBySlug, start, submit |
| `6-resultados` | `it-resultados` | list |
| `7-validacion` | `it-validacion` | list, save, delete |

Contrato: `POST {action, payload}` → `{ok: true, data}` o `{ok: false, error, status}`.

### Data Tables

Además de estas columnas, n8n añade `id`, `createdAt` y `updatedAt`. Todo es texto salvo donde se indica.

| Tabla | Columnas |
|---|---|
| `users` | userId, email, name, passwordHash (bcrypt), registeredAt |
| `projects` | projectId, userId, title, isDemo (boolean), core (JSON: configuración, variables, diseño, consentimiento, otros instrumentos, criterios), modifiedAt |
| `questions` | projectId, userId, items (JSON con todas las preguntas, en orden) |
| `scales` | projectId, userId, items (JSON de escalas, incluidas imágenes en base64) |
| `publications` | slug, projectId, userId, isOpen (boolean), snapshot (JSON del cuestionario publicado), publishedAt |
| `responses` | responseId, projectId, slug, status (`pendiente`/`completa`), answers (JSON), participantCode, consentAt, completedAt |
| `expert_reviews` | reviewId, projectId, userId, review (JSON), modifiedAt |

Preguntas y escalas se guardan en una fila por proyecto para que cada guardado sea una sola escritura por tabla.

**Capacidad:** Data Tables ofrece 50 MB en total por defecto. Cada imagen se comprime en el navegador
(máx. 240 px y ~45 KB), cada proyecto admite ~880 KB de escalas e imágenes, y la publicación guarda una copia
de las escalas usadas. El panel muestra un uso **estimado**.

## 3. Despliegue en Vercel

1. Sube la carpeta a un repositorio Git e impórtala en Vercel (framework Next.js, sin cambios de build).
2. Define `N8N_BASE_URL`, `N8N_WEBHOOK_SECRET`, `AUTH_SECRET` y `REGISTRATION_CODE`.
3. Despliega. Las rutas de IA declaran `maxDuration = 60`; comprueba que tu plan lo permita.

## 4. Pruebas

```bash
npm test           # unidad, exportaciones y flujos sobre el simulador
npm run test:e2e   # compila y recorre crear → generar → publicar → responder → resultados → exportar
npm run lint
npm run typecheck
```

`tests/e2e.test.ts` se omite si no existe una compilación previa.

## 5. Privacidad y marco legal

- No se pide nombre ni documento al encuestado. En modo anónimo no se guarda identificador y solo se registra la fecha.
- **Esto no garantiza anonimato absoluto:** n8n, Vercel u otros proveedores pueden registrar IP y hora
  (n8n además añade `createdAt` a cada fila). La IP se usa en memoria para limitar peticiones.
- Las respuestas nunca se envían a OpenAI.
- Solo el propietario del proyecto accede a sus respuestas desde la aplicación; el administrador de n8n puede ver las tablas.
- La plantilla de consentimiento alude a la **Ley N.º 29733** y su reglamento, **D.S. N.º 016-2024-JUS**
  (publicado el 30-11-2024; la ANPD indica vigencia desde el 31-03-2025).
  **Verificación parcial (5-12-2026):** se contrastó mediante búsqueda con resultados de fuentes oficiales; no se pudo leer
  el texto íntegro (gob.pe bloqueó el acceso automatizado). Antes de usarla, léelo en la fuente oficial:
  <https://www.gob.pe/institucion/smv/normas-legales/6426760-016-2024-jus> o
  <https://www3.congreso.gob.pe/Docs/DGP/DIDP/files/ds_016-2024-jus.pdf>.
  Revisa en especial menores de edad, datos sensibles y flujo transfronterizo (n8n Cloud).
  La plantilla no es asesoría legal.

## 6. Limitaciones conocidas

- El límite de peticiones vive en memoria de cada instancia; en Vercel es aproximado.
- No hay recuperación ni cambio de contraseña.
- Dos pestañas editando el mismo proyecto: gana el último guardado.
- Dos registros simultáneos con el mismo correo podrían duplicarse (Data Tables no impone unicidad).
- Una persona puede responder una encuesta más de una vez.
- Al actualizar una publicación con respuestas, las de preguntas eliminadas dejan de contarse.
- En PDF no se imprimen emojis (las caritas se dibujan) ni caracteres fuera del alfabeto latino.
- El aviso de coherencia entre escala e ítem es orientativo (palabras clave).
- La ficha de juicio de expertos no significa que el instrumento esté validado científicamente.

## Estructura

```
src/app          rutas, Server Actions y Route Handlers
src/components   interfaz compartida (barra lateral, editor, encuesta)
src/lib          dominio, validación Zod y exportaciones
src/lib/server   sesión, límites y capa de datos (repo.ts = interfaz; repo-n8n.ts = implementación)
n8n              flujos importables
scripts          generador de flujos y simulador
```

Para migrar de base de datos, implementa la interfaz `Repository` de `src/lib/server/repo.ts`.
