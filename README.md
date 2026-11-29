# FitCoach Pro · Frontend

Plataforma SaaS para entrenadores de gimnasio: alumnos, rutinas, dietas mensuales, medidas, agenda y
asistencia, retos e insignias, cardio y reportes. Este repo es **solo el frontend**; el backend
(NestJS + PostgreSQL) se conectará después. Mientras tanto, todo funciona con una API simulada (MSW).

Idioma español · USD · fechas `dd/mm/aaaa` · kg y cm.

## Stack

React 18 + TypeScript + Vite · Tailwind CSS (componentes estilo shadcn/ui sobre Radix) · React Router v6 ·
TanStack Query · React Hook Form + Zod · Recharts · React Three Fiber/Three.js · jsPDF · MSW · Axios · PWA (`vite-plugin-pwa`) ·
ESLint + Prettier · Vitest + Testing Library.

## Instalación

Requiere Node 20 o superior.

```bash
npm install
cp .env.example .env     # ya existe una copia lista para usar
npm run dev              # http://localhost:5173
```

### Cuentas de demostración (contraseña `Demo1234`)

| Rol        | Correo                | Entra a                          |
| ---------- | --------------------- | -------------------------------- |
| Entrenador | `entrenador@demo.com` | `/app` (panel completo)          |
| Alumno     | `alumno@demo.com`     | `/alumno` (portal móvil)         |
| Admin      | `admin@demo.com`      | `/admin` (planes y entrenadores) |

La pantalla de login tiene botones para rellenarlas. Los datos de ejemplo se guardan en `localStorage`
(`fcp-mock-db-v1`); para volver a los datos iniciales, borra esa clave desde las DevTools.

## Scripts

| Comando           | Qué hace                                                         |
| ----------------- | ---------------------------------------------------------------- |
| `npm run dev`     | Servidor de desarrollo con API simulada                          |
| `npm run build`   | Typecheck + build de producción en `dist/`                       |
| `npm run preview` | Sirve el build local                                             |
| `npm run lint`    | ESLint                                                           |
| `npm run format`  | Prettier                                                         |
| `npm test`        | Vitest (una pasada) · `npm run test:watch` para modo interactivo |

## Variables de entorno

| Variable         | Default | Descripción                                                                 |
| ---------------- | ------- | --------------------------------------------------------------------------- |
| `VITE_API_URL`   | `/api`  | URL base de la API. Se usa en el cliente Axios (`src/shared/api/client.ts`) |
| `VITE_USE_MOCKS` | `true`  | `true` = MSW intercepta las llamadas. `false` = se llama al backend real    |

**Cambiar al backend real:** `VITE_USE_MOCKS=false` y `VITE_API_URL=https://tu-api/api`. No hay que tocar
código: todas las llamadas pasan por el `api.ts` de cada módulo. Los endpoints que el backend debe
implementar están en [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md).

> La PWA (service worker) solo se registra en producción con `VITE_USE_MOCKS=false`: MSW y Workbox no
> pueden compartir el service worker del mismo scope.

## Docker

```bash
# Demo con API simulada
docker build -t fitcoach-pro --build-arg VITE_USE_MOCKS=true .
docker run --rm -p 8080:80 fitcoach-pro          # http://localhost:8080

# O con compose
docker compose up --build
```

Build multi-stage: Node compila, Nginx sirve `dist/` con fallback a `index.html` para el router
(`nginx.conf`). Con backend real: `--build-arg VITE_USE_MOCKS=false --build-arg VITE_API_URL=/api` y
habilita el bloque `location /api/` (proxy) comentado en `nginx.conf`.

## Estructura

```
src/
  app/        router, providers y layouts (entrenador, alumno, admin)
  modules/    auth · alumnos · rutinas · dietas · seguimiento · agenda · retos · cardio · reportes · admin
              (cada uno: pages/ components/ api.ts types.ts schemas.ts hooks.ts)
  shared/     componentes UI, hooks, utilidades (IMC, ritmo, fechas…), tipos y cliente API
  mocks/      handlers MSW y datos semilla
docs/API_CONTRACT.md
```

Reglas del código: sin lógica de negocio en los componentes (va en `hooks.ts`, `utils.ts` y
`shared/utils`); validaciones Zod en español; todas las listas tienen estados de carga, vacío y error.

## Rutas

- Públicas: `/login`, `/registro`, `/recuperar-contrasena`, `/invitacion/:token`
- Entrenador (`/app`): panel, `alumnos` (+ `nuevo`, `:id`, `:id/editar`, `:id/dieta/nueva`), `rutinas`
  (+ `nueva`, `:id`), `ejercicios`, `agenda`, `retos`, `reportes`, `sedes`
- Alumno (`/alumno`): hoy, `dieta`, `progreso`, `cardio`
- Admin (`/admin`): `planes`, `entrenadores`

Las rutas están protegidas por rol; un rol equivocado es redirigido a su propio inicio.

## Avatar 3D de medidas

La pestaña **Medidas 3D** del alumno muestra un humano 3D real (GLB, malla CC0 de MakeHuman) con 14 zonas de medición seleccionables,
historial y comparación entre fechas. Detalle, pruebas y límites en [`docs/AVATAR_3D.md`](docs/AVATAR_3D.md); regenerar los modelos en
[`tools/avatar/README.md`](tools/avatar/README.md) (`npm run avatar:todo`). Las medidas las registra una persona: el modelo no mide el cuerpo real.

## Límites conocidos del MVP

- Auth simulada (token falso `mock.<id>`); el backend real debe emitir y validar JWT.
- Listados sin paginación.
- Las imágenes y videos de ejercicios son URL externas (sin subida de archivos).
- El correo de invitación y de recuperación se simula (el enlace se muestra en pantalla).
- El `Dockerfile` no se ha podido ejecutar en este entorno; el build de Vite sí está verificado.
