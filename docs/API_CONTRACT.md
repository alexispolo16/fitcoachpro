# Contrato de API · FitCoach Pro (frontend)

Este documento describe **exactamente** lo que el frontend espera del backend (NestJS + PostgreSQL).
Hoy lo implementa MSW en `src/mocks/handlers/*`; para pasar al backend real basta con
`VITE_USE_MOCKS=false` y `VITE_API_URL=https://tu-api/api`.

## Convenciones

- Base: `VITE_API_URL` (p. ej. `https://api.fitcoach.pro/api`). Todas las rutas de abajo son relativas a ella.
- JSON en request y response. Fechas `aaaa-mm-dd` (ISO); mes `aaaa-mm`; hora `HH:mm`. Dinero en USD (número).
- Auth: `Authorization: Bearer <token>` en todo salvo `/auth/*` (excepto `/auth/me`) e `/invitaciones/*`.
- Un `401` en cualquier ruta (excepto `/auth/*`) cierra la sesión y lleva a `/login`.
- Errores: status 4xx/5xx con `{ "message": "texto en español para mostrar", "field"?: "email" }`.
  - `409` se usa para duplicados (correo, medición en la misma fecha, ejercicio en uso, sede con horarios).
- Multitenancy: el backend filtra por el entrenador del token (`ENTRENADOR`) o por el entrenador del
  alumno (`ALUMNO`). Los listados nunca devuelven datos de otro entrenador.
- Listados sin paginación en este MVP (devuelven arrays).
- IDs: strings. Días de la semana: `1` = lunes … `7` = domingo.

## Tipos

```ts
type Rol = 'ENTRENADOR' | 'ALUMNO' | 'ADMIN'
Usuario   { id, nombre, email, rol, alumnoId?, estado?, planId?, pagoRechazado? }   // estado/planId/pagoRechazado: solo ENTRENADOR
Aviso     { id, tipo, titulo, detalle, fecha, leido, enlace? }
  tipo: 'sesion'|'rutina'|'dieta'|'reto'|'insignia'|'medicion'|'asistencia'|'pago'|'acceso'
Auditoria { id, entrenadorId, usuarioNombre, accion, detalle, fecha }
  accion: 'alta_alumno'|'edicion_alumno'|'baja_alumno'|'reactivacion_alumno'|'invitacion'|'cambio_dieta'|'asignacion_rutina'
Plan      { id, nombre, precioMensual, limiteAlumnos, descripcion }
Entrenador{ id, nombre, email, telefono?, especialidad?, planId, estado, referenciaPago?, pagoReportadoEn?, pagoRechazado?, alumnosActivos, creadoEn }
Alumno    { id, entrenadorId, nombre, email, telefono?, fechaNacimiento?, sexo, objetivo, condicionInicial?,
            pesoObjetivo?, activo, invitado, consentimientoDatosEn?, creadoEn }
  objetivo: 'bajar_peso'|'ganar_musculo'|'tonificar'|'rendimiento'|'salud'
Ejercicio { id, entrenadorId, nombre, grupoMuscular, equipo, descripcion?, imagenUrl?, videoUrl? }
  grupoMuscular: 'pecho'|'espalda'|'piernas'|'gluteos'|'hombros'|'brazos'|'core'|'cardio'
  equipo: 'barra'|'mancuernas'|'maquina'|'polea'|'peso_corporal'|'otro'
Rutina    { id, entrenadorId, nombre, descripcion?, esPlantilla, dias: DiaRutina[] }
DiaRutina { id, nombre, diaSemana, ejercicios: EjercicioRutina[] }
EjercicioRutina { id, ejercicioId, series, repeticiones, cargaKg, descansoSeg, notas? }
AsignacionRutina { id, rutinaId, alumnoId, desde, hasta }
SesionRutina { id, alumnoId, fecha, diaRutinaId, items: { ejercicioRutinaId, hecho, cargaReal? }[] }
PlanAlimentacion { id, alumnoId, mes, version, motivoCambio, creadoEn, comidas: Comida[] }
Comida    { id, dia, tipo, descripcion, porciones, kcal, proteinaG, carbosG, grasasG }
  tipo: 'Desayuno'|'Colación AM'|'Almuerzo'|'Colación PM'|'Cena'
Medicion  { id, alumnoId, fecha, pesoKg, estaturaCm, imc, grasaPct?, cinturaCm?, caderaCm?, pechoCm?,
            cuelloCm?, hombrosCm?, abdomenCm?,
            brazoDerCm?, brazoIzqCm?, antebrazoDerCm?, antebrazoIzqCm?, musloDerCm?, musloIzqCm?, piernaDerCm?, piernaIzqCm? }
Sede      { id, entrenadorId, nombre, direccion, ciudad, capacidad, horarioAtencion? }
Horario   { id, alumnoId, sedeId, dia, hora, duracionMin }
Asistencia{ id, horarioId, alumnoId, fecha, estado }   estado: 'asistio'|'falto'|'justifico'
Reto      { id, alumnoId, titulo, metrica, valorMeta, valorActual, fechaLimite }   metrica: 'kg'|'km'|'reps'|'min'
Insignia  { id, alumnoId, retoId, titulo, obtenidaEn }
SesionCardio { id, alumnoId, fecha, tipo, distanciaKm, duracionMin, fcPromedio? }
  tipo: 'correr'|'caminata'|'bicicleta'|'eliptica'|'remo'
```

Campos **calculados por el backend**: `Medicion.imc` = `round(pesoKg / (estaturaCm/100)², 1)`.
El ritmo de cardio (min/km = `duracionMin / distanciaKm`) lo calcula el frontend.

---

## Auth

| Método | Ruta                           | Request                                                                                                                                                                                  | Response                                                                                         |
| ------ | ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| POST   | `/auth/login`                  | `{ email, password }`                                                                                                                                                                    | `200 { token, user: Usuario }` · `401 { message }`                                               |
| POST   | `/auth/register`               | `{ nombre, email, telefono, especialidad, password, planId }` (crea ENTRENADOR con el plan elegido y `estado: 'pendiente_pago'`)                                                         | `201 { token, user }` · `409 { message, field: 'email' }`                                        |
| POST   | `/auth/forgot-password`        | `{ email }`                                                                                                                                                                              | `200 { ok: true }` (siempre 200, exista o no el correo)                                          |
| GET    | `/auth/me`                     | —                                                                                                                                                                                        | `200 Usuario` · `401`                                                                            |
| GET    | `/invitaciones/:token`         | —                                                                                                                                                                                        | `200 { alumnoNombre, email, entrenadorNombre }` · `404 { message }` · `410 { message }` (venció) |
| POST   | `/invitaciones/:token/aceptar` | `{ password, consentimiento: true }` (crea/actualiza usuario ALUMNO, guarda `consentimientoDatosEn`, invalida el token; `400 { field: 'consentimiento' }` si no acepta; `410` si venció) | `200 { token, user }` · `404`                                                                    |

Contraseña: 8–64 caracteres, con letras y números (el frontend ya lo valida).
`telefono`: celular de Ecuador (`0991234567`, `+593991234567`). Las invitaciones **vencen a los 7 días** (`expiraEn`) y son de un solo uso.

## Alumnos (ENTRENADOR)

| Método | Ruta                                            | Request                                                                                            | Response                                                                                                                   |
| ------ | ----------------------------------------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/alumnos?q=&estado=activo\|inactivo&objetivo=` | `q` busca en nombre y correo (insensible a mayúsculas)                                             | `200 Alumno[]` ordenado por nombre                                                                                         |
| GET    | `/alumnos/:id`                                  | —                                                                                                  | `200 Alumno` · `404`                                                                                                       |
| GET    | `/alumnos/email-disponible?email=&excluirId=`   | —                                                                                                  | `200 { disponible: boolean }`                                                                                              |
| POST   | `/alumnos`                                      | `{ nombre, email, telefono?, fechaNacimiento?, sexo, objetivo, condicionInicial?, pesoObjetivo? }` | `201 Alumno` (`activo: true`) · `409 { message, field: 'email' }`                                                          |
| PUT    | `/alumnos/:id`                                  | igual que POST                                                                                     | `200 Alumno` · `409`                                                                                                       |
| PATCH  | `/alumnos/:id/estado`                           | `{ activo: boolean }`                                                                              | `200 Alumno`                                                                                                               |
| POST   | `/alumnos/:id/invitar`                          | —                                                                                                  | `200 { enlace, enviadoA }`. El backend envía el correo con el enlace `<FRONT>/invitacion/<token>`; marca `invitado = true` |

El correo es único entre alumnos y usuarios. Desactivar **no** borra historial. Superar `Plan.limiteAlumnos`
**no bloquea** la creación: el frontend muestra un aviso (ver `/entrenadores/me/plan`).

## Ejercicios (ENTRENADOR)

| Método | Ruta                    | Request                                                    | Response                                                        |
| ------ | ----------------------- | ---------------------------------------------------------- | --------------------------------------------------------------- |
| GET    | `/ejercicios?grupo=&q=` | —                                                          | `200 Ejercicio[]`                                               |
| POST   | `/ejercicios`           | `{ nombre, grupoMuscular, equipo, imagenUrl?, videoUrl? }` | `201 Ejercicio`                                                 |
| PUT    | `/ejercicios/:id`       | igual                                                      | `200 Ejercicio`                                                 |
| DELETE | `/ejercicios/:id`       | —                                                          | `200 { ok: true }` · `409 { message }` si está en alguna rutina |

## Sedes (ENTRENADOR)

| Método | Ruta         | Request                                    | Response                                                 |
| ------ | ------------ | ------------------------------------------ | -------------------------------------------------------- |
| GET    | `/sedes`     | —                                          | `200 Sede[]`                                             |
| POST   | `/sedes`     | `{ nombre, direccion, ciudad, capacidad }` | `201 Sede`                                               |
| PUT    | `/sedes/:id` | igual                                      | `200 Sede`                                               |
| DELETE | `/sedes/:id` | —                                          | `200 { ok: true }` · `409 { message }` si tiene horarios |

## Mediciones y progreso

| Método | Ruta                      | Request                                                                   | Response                                             |
| ------ | ------------------------- | ------------------------------------------------------------------------- | ---------------------------------------------------- |
| GET    | `/alumnos/:id/mediciones` | —                                                                         | `200 Medicion[]` ordenado por `fecha` **ascendente** |
| POST   | `/alumnos/:id/mediciones` | `{ fecha, pesoKg, estaturaCm, grasaPct?, cinturaCm?, caderaCm?, pechoCm?, |

            brazoDerCm?, brazoIzqCm?, antebrazoDerCm?, antebrazoIzqCm?, musloDerCm?, musloIzqCm?, piernaDerCm?, piernaIzqCm? }` | `201 Medicion` (con `imc`) · `409 { field: 'fecha' }` si ya existe esa fecha |

| PATCH | `/mediciones/:id` | cualquier subconjunto de los campos de medición (p. ej. `{ cinturaCm: 82 }`) | `200 Medicion` (recalcula `imc` si cambian peso/estatura) · `404` |
| DELETE | `/mediciones/:id` | — | `200 { ok: true }` |

Diferencias con la medición anterior y % de avance al peso objetivo se calculan en el frontend
(`avance = (actual − inicial) / (objetivo − inicial)`, acotado a 0–100).

## Rutinas

| Método | Ruta                                       | Request                                                                     | Response                                                                                                                                                                             |
| ------ | ------------------------------------------ | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| GET    | `/rutinas`                                 | —                                                                           | `200 Rutina[]` (plantillas y no plantillas)                                                                                                                                          |
| GET    | `/rutinas/:id`                             | —                                                                           | `200 Rutina` · `404`                                                                                                                                                                 |
| POST   | `/rutinas`                                 | `{ nombre, descripcion?, esPlantilla, dias: DiaRutina[] }`                  | `201 Rutina`                                                                                                                                                                         |
| PUT    | `/rutinas/:id`                             | igual (reemplaza todos los días)                                            | `200 Rutina`                                                                                                                                                                         |
| DELETE | `/rutinas/:id`                             | —                                                                           | `200 { ok: true }` (borra también sus asignaciones)                                                                                                                                  |
| POST   | `/rutinas/:id/asignar`                     | `{ alumnoIds: string[], desde, hasta }`                                     | `201 AsignacionRutina[]`. Reemplaza las asignaciones del alumno que se solapen con el rango                                                                                          |
| GET    | `/alumnos/:id/asignaciones`                | —                                                                           | `200 AsignacionRutina[]`                                                                                                                                                             |
| GET    | `/alumnos/:id/rutina-hoy?fecha=aaaa-mm-dd` | —                                                                           | `200 { asignacion: AsignacionRutina\|null, rutina: Rutina\|null, dia: DiaRutina\|null, sesion: SesionRutina\|null }`. `dia` = día de la rutina cuyo `diaSemana` coincide con `fecha` |
| PUT    | `/alumnos/:id/sesiones-rutina`             | `{ fecha, diaRutinaId, items: { ejercicioRutinaId, hecho, cargaReal? }[] }` | `200 SesionRutina` (upsert por alumno + fecha)                                                                                                                                       |

## Dietas

| Método | Ruta                  | Request                                    | Response                                                                                                    |
| ------ | --------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| GET    | `/alumnos/:id/dietas` | —                                          | `200 PlanAlimentacion[]`, **todas las versiones**, orden `mes` desc, `version` desc                         |
| POST   | `/alumnos/:id/dietas` | `{ mes, motivoCambio, comidas: Comida[] }` | `201 PlanAlimentacion`. Crea **siempre una versión nueva** del mes (`version = max + 1`); nunca sobrescribe |

La versión vigente de un mes es la de `version` más alta.

## Agenda y asistencia

| Método | Ruta                                   | Request                                        | Response                                                                                                                           |
| ------ | -------------------------------------- | ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/horarios?alumnoId=`                  | —                                              | `200 Horario[]`                                                                                                                    |
| POST   | `/horarios`                            | `{ alumnoId, sedeId, dia, hora, duracionMin }` | `201 Horario`. La UI asigna días de **lunes a viernes** (`dia` 1–5), una llamada por día, cada uno con su propia `hora` y `sedeId` |
| PUT    | `/horarios/:id`                        | igual                                          | `200 Horario`                                                                                                                      |
| DELETE | `/horarios/:id`                        | —                                              | `200 { ok: true }` (borra sus asistencias)                                                                                         |
| GET    | `/asistencias?desde=&hasta=&alumnoId=` | —                                              | `200 Asistencia[]`                                                                                                                 |
| PUT    | `/asistencias`                         | `{ horarioId, alumnoId, fecha, estado }`       | `200 Asistencia` (upsert por horario + fecha)                                                                                      |

Los **cruces** no se rechazan: se avisan en el frontend (mismo alumno solapado, o sede sobre su `capacidad`).
% de asistencia = `asistió / (asistió + faltó)`; las justificadas no cuentan.

## Retos e insignias

| Método | Ruta                   | Request                                                 | Response                                                                                          |
| ------ | ---------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| GET    | `/retos?alumnoId=`     | —                                                       | `200 Reto[]`                                                                                      |
| POST   | `/retos`               | `{ alumnoId, titulo, metrica, valorMeta, fechaLimite }` | `201 Reto` (`valorActual: 0`)                                                                     |
| PUT    | `/retos/:id`           | campos de Reto                                          | `200 Reto`                                                                                        |
| PATCH  | `/retos/:id/progreso`  | `{ valorActual }`                                       | `200 Reto`. Si `valorActual >= valorMeta` y no existe insignia, **el backend crea la `Insignia`** |
| DELETE | `/retos/:id`           | —                                                       | `200 { ok: true }` (las insignias se conservan)                                                   |
| GET    | `/insignias?alumnoId=` | —                                                       | `200 Insignia[]`                                                                                  |

## Cardio

| Método | Ruta                  | Request                                                  | Response                                |
| ------ | --------------------- | -------------------------------------------------------- | --------------------------------------- |
| GET    | `/alumnos/:id/cardio` | —                                                        | `200 SesionCardio[]` orden `fecha` desc |
| POST   | `/alumnos/:id/cardio` | `{ fecha, tipo, distanciaKm, duracionMin, fcPromedio? }` | `201 SesionCardio`                      |
| DELETE | `/cardio/:id`         | —                                                        | `200 { ok: true }`                      |

## Reportes

| Método | Ruta                                            | Response                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------ | ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/reportes/dashboard`                           | `200 { alumnosActivos, asistenciaSemanal: { dia: 'Lun'…'Vie', asistio, falto }[] (semana actual lun–vie), asistenciaSemanalPct: number\|null, sinMedicion30d: Alumno[] (activos sin medición en 30 días), retosPorCumplir: (Reto & { alumnoNombre })[] (no cumplidos, vencen en ≤ 14 días), sesionesHoy: { id, hora, duracionMin, alumnoNombre, sedeNombre }[] (horarios de hoy, máx. 3, por hora), alumnosConFaltas: { id, nombre, faltas }[] (activos con ≥ 2 faltas en 14 días, máx. 3) }` |
| GET    | `/reportes/comparativo?alumnoId=&desde=&hasta=` | `200 { alumno, actual: PeriodoStats, anterior: PeriodoStats }`. `anterior` = periodo inmediatamente previo de la misma duración                                                                                                                                                                                                                                                                                                                                                               |

```ts
PeriodoStats { desde, hasta,
  pesoKg, grasaPct: number|null,                  // última medición del periodo
  medidas: { cinturaCm, caderaCm, pechoCm, brazoDerCm, brazoIzqCm, antebrazoDerCm, antebrazoIzqCm,
             musloDerCm, musloIzqCm, piernaDerCm, piernaIzqCm: number|null },
  asistenciaPct: number|null,
  cardioSesiones, cardioKm, cardioMin,
  retosCumplidos, retosTotal }                                                       // retos con fechaLimite dentro del periodo
```

La exportación a PDF y la vista imprimible se generan en el frontend (jsPDF / `window.print`).

## Planes y administración

| Método | Ruta                             | Rol        | Request                                                                 | Response                                                                                                                                                           |
| ------ | -------------------------------- | ---------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| GET    | `/planes`                        | cualquiera | —                                                                       | `200 Plan[]`                                                                                                                                                       |
| GET    | `/entrenadores/me/plan`          | ENTRENADOR | —                                                                       | `200 { plan, alumnosActivos, limite, excedido }` (`excedido = alumnosActivos > limite`)                                                                            |
| POST   | `/admin/planes`                  | ADMIN      | `{ nombre, precioMensual, limiteAlumnos, descripcion }`                 | `201 Plan`                                                                                                                                                         |
| PUT    | `/admin/planes/:id`              | ADMIN      | igual                                                                   | `200 Plan`                                                                                                                                                         |
| GET    | `/admin/entrenadores`            | ADMIN      | —                                                                       | `200 Entrenador[]`                                                                                                                                                 |
| PATCH  | `/admin/entrenadores/:id/plan`   | ADMIN      | `{ planId }`                                                            | `200 Entrenador`                                                                                                                                                   |
| PATCH  | `/admin/entrenadores/:id/estado` | ADMIN      | `{ estado: 'pendiente_pago'\|'por_verificar'\|'activo'\|'suspendido' }` | `200 Entrenador` (Aprobar/Activar → `activo`, Desactivar → `suspendido`, Rechazar comprobante → `pendiente_pago` con `pagoRechazado: true` y sin `referenciaPago`) |
| GET    | `/pagos/datos-bancarios`         | ENTRENADOR | —                                                                       | `200 { banco, tipoCuenta, numeroCuenta, titular, identificacion, email }`                                                                                          |
| POST   | `/pagos/reportar`                | ENTRENADOR | `{ referencia }`                                                        | `200 Entrenador` (`pendiente_pago` → `por_verificar`)                                                                                                              |

**Pago por transferencia.** `Entrenador.estado` ∈ `pendiente_pago` → `por_verificar` → `activo` (o `suspendido`).
`Usuario` (ENTRENADOR) incluye `estado` y `planId`. El backend debe responder `403` a todo recurso de entrenador
mientras `estado ≠ activo`; el frontend lo redirige a `/pago`. Los datos bancarios del mock son de ejemplo.

Planes por defecto: **Básico** (US$ 9 · 8 alumnos), **Pro** (US$ 19 · 25), **Premium** (US$ 39 · 100).

## Avisos y recordatorios (HU22)

| Método | Ruta                 | Rol        | Response                                                          |
| ------ | -------------------- | ---------- | ----------------------------------------------------------------- |
| GET    | `/avisos`            | cualquiera | `200 Aviso[]` del usuario: sin leer primero, luego por fecha desc |
| POST   | `/avisos/:id/leer`   | cualquiera | `200 { ok: true }`                                                |
| POST   | `/avisos/leer-todos` | cualquiera | `200 { ok: true }`                                                |

Hay dos clases de avisos. **Por evento** (se guardan): rutina asignada, dieta nueva o modificada, reto nuevo,
reto cumplido con insignia (al alumno **y** a su entrenador), alumno que activó su acceso. **Recordatorios**
(se calculan al consultar): sesión de hoy/mañana, rutina del día sin completar, reto por vencer
(≤ 7 días el alumno, ≤ 14 el entrenador), alumno sin medición en 30 días, alumno con ≥ 2 faltas en
14 días, comprobante de pago por verificar (ADMIN). El frontend consulta `/avisos` cada 30 s.

## Auditoría (RNF11)

| Método | Ruta         | Rol        | Response                                                                                                                                                                                   |
| ------ | ------------ | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| GET    | `/auditoria` | ENTRENADOR | `200 Auditoria[]` de sus acciones, fecha desc (máx. 200). Registra altas, ediciones y bajas de alumnos, invitaciones, asignaciones de rutina y cambios de dieta, con usuario, fecha y hora |

## Permisos por rol y aislamiento (RNF02)

- Todo requiere `Authorization` salvo `/auth/*`, `/invitaciones/*` y `GET /planes`.
- `ALUMNO`: solo lee sus propios datos y puede registrar su ejecución de rutina, su cardio y el progreso de
  **sus** retos. El resto de escrituras devuelve `403`. `/admin/*` es solo `ADMIN`; `/pagos/*`, `/alumnos` (escritura),
  `/reportes/*` y `/auditoria` son solo `ENTRENADOR`.
- Un recurso de otro entrenador responde `404` (no `403`), para no revelar que existe.
- Un horario con **cruce del mismo alumno** se rechaza en la interfaz (no se puede guardar); el cruce por
  capacidad de sede solo advierte.
