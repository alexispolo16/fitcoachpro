import type { Plan, Entrenador } from '@/modules/admin/types'
import type { RegistroAuditoria } from '@/modules/auditoria/types'
import type { Aviso } from '@/modules/avisos/types'
import type { Alumno } from '@/modules/alumnos/types'
import type { Asistencia, Horario, Sede } from '@/modules/agenda/types'
import type { SesionCardio } from '@/modules/cardio/types'
import type { PlanAlimentacion } from '@/modules/dietas/types'
import type { Insignia, Reto } from '@/modules/retos/types'
import type { AsignacionRutina, Ejercicio, Rutina, SesionRutina } from '@/modules/rutinas/types'
import type { Medicion } from '@/modules/seguimiento/types'
import { calcIMC } from '@/shared/utils/health'
import { addDays, diaSemana, hoyISO, mesActual } from '@/shared/utils/format'

export interface UserRecord {
  id: string
  nombre: string
  email: string
  password: string
  rol: 'ENTRENADOR' | 'ALUMNO' | 'ADMIN'
  alumnoId?: string
  entrenadorId?: string
}

export interface Database {
  users: UserRecord[]
  planes: Plan[]
  entrenadores: Array<Omit<Entrenador, 'alumnosActivos'>>
  alumnos: Alumno[]
  ejercicios: Ejercicio[]
  sedes: Sede[]
  mediciones: Medicion[]
  rutinas: Rutina[]
  asignaciones: AsignacionRutina[]
  sesionesRutina: SesionRutina[]
  dietas: PlanAlimentacion[]
  horarios: Horario[]
  asistencias: Asistencia[]
  retos: Reto[]
  insignias: Insignia[]
  cardio: SesionCardio[]
  invitaciones: Array<{ token: string; alumnoId: string; expiraEn?: string }>
  /** Avisos generados por eventos (insignias, asignaciones…), con su dueño. */
  avisos: Array<Aviso & { usuarioId: string }>
  /** Avisos calculados que el usuario ya leyó: `${usuarioId}:${avisoId}` */
  avisosLeidos: string[]
  auditoria: RegistroAuditoria[]
}

// Generador pseudoaleatorio determinista: el seed es igual en cada recarga.
function rng(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const T1 = 't1'
const NOMBRES: Array<[string, string, Alumno['objetivo'], number, number, number]> = [
  // nombre, email, objetivo, pesoInicial, estatura, pesoObjetivo
  ['Valentina Cevallos', 'valentina.cevallos@correo.com', 'bajar_peso', 78, 163, 68],
  ['Mateo Andrade', 'mateo.andrade@correo.com', 'ganar_musculo', 66, 176, 74],
  ['Camila Zambrano', 'camila.zambrano@correo.com', 'tonificar', 61, 165, 58],
  ['Sebastián Proaño', 'sebastian.proano@correo.com', 'rendimiento', 72, 178, 72],
  ['Daniela Játiva', 'daniela.jativa@correo.com', 'bajar_peso', 84, 160, 70],
  ['Joaquín Burbano', 'joaquin.burbano@correo.com', 'ganar_musculo', 70, 181, 80],
  ['Isabella Salazar', 'isabella.salazar@correo.com', 'salud', 69, 168, 64],
  ['Nicolás Paredes', 'nicolas.paredes@correo.com', 'bajar_peso', 95, 177, 82],
  ['Renata Villacís', 'renata.villacis@correo.com', 'tonificar', 58, 162, 56],
  ['Emilio Tapia', 'emilio.tapia@correo.com', 'rendimiento', 76, 183, 78],
]

const EJERCICIOS: Array<[string, Ejercicio['grupoMuscular'], Ejercicio['equipo']]> = [
  ['Press de banca plano', 'pecho', 'barra'],
  ['Press inclinado con mancuernas', 'pecho', 'mancuernas'],
  ['Aperturas en polea', 'pecho', 'polea'],
  ['Fondos en paralelas', 'pecho', 'peso_corporal'],
  ['Dominadas', 'espalda', 'peso_corporal'],
  ['Remo con barra', 'espalda', 'barra'],
  ['Jalón al pecho', 'espalda', 'polea'],
  ['Remo en máquina', 'espalda', 'maquina'],
  ['Sentadilla libre', 'piernas', 'barra'],
  ['Prensa de piernas', 'piernas', 'maquina'],
  ['Zancadas con mancuernas', 'piernas', 'mancuernas'],
  ['Extensión de cuádriceps', 'piernas', 'maquina'],
  ['Curl femoral', 'piernas', 'maquina'],
  ['Hip thrust', 'gluteos', 'barra'],
  ['Patada de glúteo en polea', 'gluteos', 'polea'],
  ['Press militar', 'hombros', 'barra'],
  ['Elevaciones laterales', 'hombros', 'mancuernas'],
  ['Face pull', 'hombros', 'polea'],
  ['Curl de bíceps con barra', 'brazos', 'barra'],
  ['Extensión de tríceps en polea', 'brazos', 'polea'],
  ['Plancha abdominal', 'core', 'peso_corporal'],
  ['Crunch en polea', 'core', 'polea'],
  ['Elevación de piernas colgado', 'core', 'peso_corporal'],
  ['Trote en cinta', 'cardio', 'maquina'],
]

export function buildSeed(): Database {
  const rand = rng(42)
  const hoy = hoyISO()
  const mes = mesActual()

  const planes: Plan[] = [
    {
      id: 'plan-basico',
      nombre: 'Básico',
      precioMensual: 9,
      limiteAlumnos: 8,
      descripcion: 'Para empezar con un grupo pequeño.',
    },
    {
      id: 'plan-pro',
      nombre: 'Pro',
      precioMensual: 19,
      limiteAlumnos: 25,
      descripcion: 'Para entrenadores con cartera estable.',
    },
    {
      id: 'plan-premium',
      nombre: 'Premium',
      precioMensual: 39,
      limiteAlumnos: 100,
      descripcion: 'Para estudios y equipos de entrenamiento.',
    },
  ]

  const alumnos: Alumno[] = NOMBRES.map(([nombre, email, objetivo, , , pesoObjetivo], i) => ({
    id: `a${i + 1}`,
    entrenadorId: T1,
    nombre,
    email,
    telefono: `09${Math.floor(10000000 + rand() * 89999999)}`,
    sexo: ['Valentina', 'Camila', 'Daniela', 'Isabella', 'Renata'].includes(nombre.split(' ')[0])
      ? 'mujer'
      : 'hombre',
    fechaNacimiento: `${1985 + ((i * 3) % 15)}-0${(i % 9) + 1}-1${i % 9}`,
    objetivo,
    condicionInicial:
      i % 3 === 0
        ? 'Sedentario, sin lesiones previas.'
        : i % 3 === 1
          ? 'Entrena de forma irregular desde hace un año.'
          : 'Molestia leve en rodilla derecha; evitar impacto.',
    pesoObjetivo,
    activo: i !== 9,
    invitado: i < 6,
    creadoEn: addDays(hoy, -200 + i * 12),
  }))

  const users: UserRecord[] = [
    {
      id: 'u-admin',
      nombre: 'Administración FitCoach',
      email: 'admin@demo.com',
      password: 'Demo1234',
      rol: 'ADMIN',
    },
    {
      id: T1,
      nombre: 'Carlos Mendoza',
      email: 'entrenador@demo.com',
      password: 'Demo1234',
      rol: 'ENTRENADOR',
    },
    {
      id: 't2',
      nombre: 'Lucía Granda',
      email: 'lucia@demo.com',
      password: 'Demo1234',
      rol: 'ENTRENADOR',
    },
    {
      id: 't3',
      nombre: 'Andrés Salazar',
      email: 'andres@demo.com',
      password: 'Demo1234',
      rol: 'ENTRENADOR',
    },
    {
      id: 'u-a1',
      nombre: alumnos[0].nombre,
      email: 'alumno@demo.com',
      password: 'Demo1234',
      rol: 'ALUMNO',
      alumnoId: 'a1',
      entrenadorId: T1,
    },
  ]

  const entrenadores = [
    {
      id: T1,
      nombre: 'Carlos Mendoza',
      email: 'entrenador@demo.com',
      telefono: '0991234567',
      especialidad: 'Hipertrofia y fuerza',
      planId: 'plan-pro',
      estado: 'activo' as const,
      creadoEn: addDays(hoy, -240),
    },
    {
      id: 't2',
      nombre: 'Lucía Granda',
      email: 'lucia@demo.com',
      telefono: '0987654321',
      especialidad: 'Funcional y pérdida de peso',
      planId: 'plan-basico',
      estado: 'activo' as const,
      creadoEn: addDays(hoy, -90),
    },
    {
      id: 't3',
      nombre: 'Andrés Salazar',
      email: 'andres@demo.com',
      telefono: '0998877665',
      especialidad: 'Rendimiento deportivo',
      planId: 'plan-pro',
      estado: 'por_verificar' as const,
      referenciaPago: 'TRF-004821',
      pagoReportadoEn: addDays(hoy, -1),
      creadoEn: addDays(hoy, -2),
    },
  ]

  const ejercicios: Ejercicio[] = EJERCICIOS.map(([nombre, grupoMuscular, equipo], i) => ({
    id: `e${i + 1}`,
    entrenadorId: T1,
    nombre,
    grupoMuscular,
    equipo,
  }))

  const sedes: Sede[] = [
    {
      id: 's1',
      entrenadorId: T1,
      nombre: 'PowerHouse La Carolina',
      direccion: 'Av. Shyris N36-120 y Naciones Unidas',
      ciudad: 'Quito',
      capacidad: 3,
    },
    {
      id: 's2',
      entrenadorId: T1,
      nombre: 'Iron Box Cumbayá',
      direccion: 'Vía Interoceánica km 12, C.C. Scala',
      ciudad: 'Cumbayá',
      capacidad: 4,
    },
    {
      id: 's3',
      entrenadorId: T1,
      nombre: 'Studio Parque Metropolitano',
      direccion: 'Calle Guanguiltagua s/n',
      ciudad: 'Quito',
      capacidad: 6,
    },
  ]

  // Mediciones: una por mes, seis meses, tendencia hacia el objetivo.
  // a9 y a10 sin medición reciente (alertas del dashboard).
  const mediciones: Medicion[] = []
  NOMBRES.forEach(([, , , pesoIni, est, pesoObj], i) => {
    const meses = i === 8 ? [7, 6, 5] : i === 9 ? [6, 5] : [5, 4, 3, 2, 1, 0]
    meses.forEach((m, k) => {
      const progreso = (k + 1) / meses.length
      const peso =
        Math.round((pesoIni + (pesoObj - pesoIni) * progreso * 0.7 + (rand() - 0.5)) * 10) / 10
      const fecha = addDays(hoy, -m * 30 - Math.floor(rand() * 4))
      mediciones.push({
        id: `m-${i + 1}-${k}`,
        alumnoId: `a${i + 1}`,
        fecha,
        pesoKg: peso,
        estaturaCm: est,
        imc: calcIMC(peso, est) ?? 0,
        grasaPct: Math.round((26 - progreso * 4 + rand() * 1.2) * 10) / 10,
        cinturaCm: Math.round(86 - progreso * 6 + rand()),
        caderaCm: Math.round(100 - progreso * 3 + rand()),
        pechoCm: Math.round(98 + progreso * 2 + rand()),
        cuelloCm: Math.round((36 + progreso * 0.5 + rand() * 0.8) * 10) / 10,
        hombrosCm: Math.round(112 + progreso * 2 + rand() * 2),
        abdomenCm: Math.round(88 - progreso * 6 + rand() * 1.5),
        // Pequeña asimetría natural entre lado derecho e izquierdo (dominante +0–1 cm).
        brazoDerCm: Math.round(31 + progreso * 1.5 + rand()),
        brazoIzqCm: Math.round(30 + progreso * 1.5 + rand()),
        antebrazoDerCm: Math.round(26 + progreso * 0.8 + rand()),
        antebrazoIzqCm: Math.round(25 + progreso * 0.8 + rand()),
        musloDerCm: Math.round(57 + progreso * 1 + rand()),
        musloIzqCm: Math.round(56 + progreso * 1 + rand()),
        piernaDerCm: Math.round(37 + progreso * 0.5 + rand()),
        piernaIzqCm: Math.round(36 + progreso * 0.5 + rand()),
      })
    })
  })

  const ex = (n: number, series: number, reps: number, kg: number, desc = 90) => ({
    id: `er-${Math.random().toString(36).slice(2, 8)}`,
    ejercicioId: `e${n}`,
    series,
    repeticiones: reps,
    cargaKg: kg,
    descansoSeg: desc,
  })
  // Dos alumnos con obesidad severa (medidas muy amplias) para probar casos extremos.
  const severos = [
    {
      id: 'a11',
      nombre: 'Roberto Cáceres',
      email: 'roberto.caceres@correo.com',
      sexo: 'hombre' as const,
      est: 172,
      pesoObj: 105,
      serie: {
        peso: [142, 139, 137, 135, 133, 131],
        cuello: [46, 45.5, 45, 44.8, 44.6, 44.5],
        hombros: [142, 141, 140, 140, 139, 139],
        pecho: [138, 137, 136, 135, 134, 133],
        abdomen: [152, 150, 148, 146, 144, 142],
        cintura: [144, 143, 141, 139, 137, 136],
        cadera: [148, 147, 146, 145, 143, 142],
        brazo: [46, 45.5, 45, 44, 43.5, 43],
        antebrazo: [36, 36, 35.5, 35.5, 35, 35],
        muslo: [82, 81, 80, 79, 78.5, 78],
        pierna: [52, 51.5, 51, 50.5, 50, 50],
        grasa: [44, 43.5, 43, 42, 41.5, 41],
      },
    },
    {
      id: 'a12',
      nombre: 'Rosa Mejía',
      email: 'rosa.mejia@correo.com',
      sexo: 'mujer' as const,
      est: 160,
      pesoObj: 85,
      serie: {
        peso: [124, 121, 118, 115, 112, 109],
        cuello: [41, 40.5, 40, 40, 39.5, 39],
        hombros: [124, 123, 122, 121, 120, 119],
        pecho: [126, 124, 122, 121, 120, 118],
        abdomen: [138, 135, 132, 130, 127, 125],
        cintura: [128, 126, 124, 121, 119, 117],
        cadera: [150, 148, 146, 144, 142, 140],
        brazo: [42, 41.5, 41, 40, 39.5, 39],
        antebrazo: [31, 31, 30.5, 30, 30, 29.5],
        muslo: [85, 84, 82, 81, 80, 78],
        pierna: [51, 50.5, 50, 49.5, 49, 48.5],
        grasa: [52, 51, 50, 49, 48, 47],
      },
    },
  ]
  for (const x of severos) {
    alumnos.push({
      id: x.id,
      entrenadorId: T1,
      nombre: x.nombre,
      email: x.email,
      telefono: '0991112233',
      objetivo: 'bajar_peso',
      condicionInicial: 'Obesidad grado III. Control médico en curso; evitar impacto.',
      pesoObjetivo: x.pesoObj,
      sexo: x.sexo,
      activo: true,
      invitado: false,
      creadoEn: addDays(hoy, -190),
    })
    x.serie.peso.forEach((peso, k) => {
      const g = <T extends number>(a: T[]) => a[k]
      mediciones.push({
        id: `m-${x.id}-${k}`,
        alumnoId: x.id,
        fecha: addDays(hoy, -(5 - k) * 30 - 2),
        pesoKg: peso,
        estaturaCm: x.est,
        imc: calcIMC(peso, x.est) ?? 0,
        grasaPct: g(x.serie.grasa),
        cuelloCm: g(x.serie.cuello),
        hombrosCm: g(x.serie.hombros),
        pechoCm: g(x.serie.pecho),
        abdomenCm: g(x.serie.abdomen),
        cinturaCm: g(x.serie.cintura),
        caderaCm: g(x.serie.cadera),
        brazoDerCm: g(x.serie.brazo),
        brazoIzqCm: g(x.serie.brazo) - 0.5,
        antebrazoDerCm: g(x.serie.antebrazo),
        antebrazoIzqCm: g(x.serie.antebrazo) - 0.5,
        musloDerCm: g(x.serie.muslo),
        musloIzqCm: g(x.serie.muslo) - 1,
        piernaDerCm: g(x.serie.pierna),
        piernaIzqCm: g(x.serie.pierna) - 0.5,
      })
    })
  }

  const rutinas: Rutina[] = [
    {
      id: 'r1',
      entrenadorId: T1,
      nombre: 'Fuerza total · 5 días',
      descripcion: 'Torso/pierna dividido para ganar fuerza base.',
      esPlantilla: true,
      dias: [
        {
          id: 'r1d1',
          nombre: 'Torso A · empuje',
          diaSemana: 1,
          ejercicios: [ex(1, 4, 8, 60), ex(2, 3, 10, 18), ex(16, 3, 10, 30), ex(20, 3, 12, 20, 60)],
        },
        {
          id: 'r1d2',
          nombre: 'Pierna A',
          diaSemana: 2,
          ejercicios: [
            ex(9, 4, 8, 70, 120),
            ex(10, 3, 12, 120),
            ex(13, 3, 12, 35),
            ex(21, 3, 45, 0, 45),
          ],
        },
        {
          id: 'r1d3',
          nombre: 'Torso B · tracción',
          diaSemana: 4,
          ejercicios: [ex(5, 4, 6, 0), ex(6, 4, 8, 50), ex(7, 3, 10, 45), ex(19, 3, 12, 25, 60)],
        },
        {
          id: 'r1d4',
          nombre: 'Pierna B · glúteo',
          diaSemana: 5,
          ejercicios: [
            ex(14, 4, 10, 80),
            ex(11, 3, 12, 16),
            ex(12, 3, 12, 40),
            ex(23, 3, 12, 0, 45),
          ],
        },
        {
          id: 'r1d5',
          nombre: 'Movilidad y core',
          diaSemana: 7,
          ejercicios: [ex(21, 3, 45, 0, 45), ex(22, 3, 15, 0, 45), ex(24, 1, 20, 0, 0)],
        },
      ],
    },
    {
      id: 'r2',
      entrenadorId: T1,
      nombre: 'Full body · 3 días',
      descripcion: 'Cuerpo completo para iniciar o retomar.',
      esPlantilla: true,
      dias: [
        {
          id: 'r2d1',
          nombre: 'Full body A',
          diaSemana: 1,
          ejercicios: [ex(9, 3, 12, 40), ex(1, 3, 10, 40), ex(8, 3, 12, 35), ex(21, 3, 30, 0, 45)],
        },
        {
          id: 'r2d2',
          nombre: 'Full body B',
          diaSemana: 3,
          ejercicios: [ex(10, 3, 12, 80), ex(2, 3, 12, 14), ex(7, 3, 12, 35), ex(17, 3, 15, 6, 45)],
        },
        {
          id: 'r2d3',
          nombre: 'Full body C',
          diaSemana: 5,
          ejercicios: [
            ex(14, 3, 12, 50),
            ex(16, 3, 10, 25),
            ex(6, 3, 10, 40),
            ex(22, 3, 15, 25, 45),
          ],
        },
      ],
    },
  ]

  const asignaciones: AsignacionRutina[] = [
    {
      id: 'as1',
      rutinaId: 'r1',
      alumnoId: 'a1',
      desde: addDays(hoy, -20),
      hasta: addDays(hoy, 40),
    },
    {
      id: 'as2',
      rutinaId: 'r1',
      alumnoId: 'a2',
      desde: addDays(hoy, -20),
      hasta: addDays(hoy, 40),
    },
    {
      id: 'as3',
      rutinaId: 'r2',
      alumnoId: 'a3',
      desde: addDays(hoy, -10),
      hasta: addDays(hoy, 50),
    },
    {
      id: 'as4',
      rutinaId: 'r2',
      alumnoId: 'a5',
      desde: addDays(hoy, -10),
      hasta: addDays(hoy, 50),
    },
  ]

  const comida = (
    dia: number,
    tipo: PlanAlimentacion['comidas'][number]['tipo'],
    descripcion: string,
    kcal: number,
    p: number,
    c: number,
    g: number,
  ) => ({
    id: `c-${dia}-${tipo}-${Math.random().toString(36).slice(2, 6)}`,
    dia,
    tipo,
    descripcion,
    porciones: 1,
    kcal,
    proteinaG: p,
    carbosG: c,
    grasasG: g,
  })
  const dia = (d: number, extra = 0) => [
    comida(
      d,
      'Desayuno',
      '2 huevos revueltos, 2 tostadas integrales y papaya',
      420 + extra,
      24,
      48,
      14,
    ),
    comida(d, 'Colación AM', 'Yogur natural con nueces', 180, 10, 14, 9),
    comida(d, 'Almuerzo', 'Pechuga a la plancha, arroz integral y ensalada', 580, 42, 62, 16),
    comida(d, 'Colación PM', 'Banano y mantequilla de maní', 190, 5, 28, 8),
    comida(d, 'Cena', 'Filete de pescado, verduras al vapor y quinua', 450, 36, 38, 14),
  ]
  const dietas: PlanAlimentacion[] = [
    {
      id: 'd1',
      alumnoId: 'a1',
      mes,
      version: 1,
      motivoCambio: 'Plan inicial del mes',
      creadoEn: addDays(hoy, -14),
      comidas: [1, 2, 3, 4, 5, 6, 7].flatMap((d) => dia(d, 60)),
    },
    {
      id: 'd2',
      alumnoId: 'a1',
      mes,
      version: 2,
      motivoCambio: 'Bajamos 100 kcal en el desayuno: el peso se estancó la semana 2',
      creadoEn: addDays(hoy, -5),
      comidas: [1, 2, 3, 4, 5, 6, 7].flatMap((d) => dia(d)),
    },
  ]

  // Horarios: dos o tres sesiones por semana por alumno activo.
  const horas = ['06:00', '07:00', '08:00', '17:00', '18:00', '19:00']
  const horarios: Horario[] = []
  alumnos.slice(0, 9).forEach((a, i) => {
    const dias = [
      [1, 3, 5],
      [2, 4],
      [1, 4],
      [2, 5],
      [3, 5],
      [1, 3],
      [2, 4, 5],
      [1, 5],
      [2, 4],
    ][i]
    dias.forEach((d) =>
      horarios.push({
        id: `h-${a.id}-${d}`,
        alumnoId: a.id,
        sedeId: `s${(i % 3) + 1}`,
        dia: d,
        hora: horas[(i + d) % horas.length],
        duracionMin: 60,
      }),
    )
  })
  // Cruce intencional: a2 y a7 comparten hora en la sede s1 (capacidad 3 no se supera) y a1 tiene choque en lunes.
  horarios.push({
    id: 'h-cruce',
    alumnoId: 'a1',
    sedeId: 's2',
    dia: 1,
    hora: horas[(0 + 1) % horas.length],
    duracionMin: 60,
  })

  // Asistencias de los últimos 30 días según los horarios.
  const asistencias: Asistencia[] = []
  for (let off = 30; off >= 1; off--) {
    const fecha = addDays(hoy, -off)
    horarios
      .filter((h) => h.dia === diaSemana(fecha) && h.id !== 'h-cruce')
      .forEach((h) => {
        const r = rand()
        asistencias.push({
          id: `at-${h.id}-${fecha}`,
          horarioId: h.id,
          alumnoId: h.alumnoId,
          fecha,
          estado: r < 0.78 ? 'asistio' : r < 0.9 ? 'falto' : 'justifico',
        })
      })
  }

  const retos: Reto[] = [
    {
      id: 'rt1',
      alumnoId: 'a1',
      titulo: 'Correr 5 km sin parar',
      metrica: 'km',
      valorMeta: 5,
      valorActual: 4.2,
      fechaLimite: addDays(hoy, 12),
    },
    {
      id: 'rt2',
      alumnoId: 'a2',
      titulo: 'Prensa de piernas 150 kg',
      metrica: 'kg',
      valorMeta: 150,
      valorActual: 135,
      fechaLimite: addDays(hoy, 20),
    },
    {
      id: 'rt3',
      alumnoId: 'a3',
      titulo: '10 dominadas seguidas',
      metrica: 'reps',
      valorMeta: 10,
      valorActual: 10,
      fechaLimite: addDays(hoy, -5),
    },
    {
      id: 'rt4',
      alumnoId: 'a4',
      titulo: 'Correr 10 km',
      metrica: 'km',
      valorMeta: 10,
      valorActual: 8.5,
      fechaLimite: addDays(hoy, 6),
    },
    {
      id: 'rt5',
      alumnoId: 'a5',
      titulo: 'Plancha 3 minutos',
      metrica: 'min',
      valorMeta: 3,
      valorActual: 1.5,
      fechaLimite: addDays(hoy, -2),
    },
  ]
  const insignias: Insignia[] = [
    {
      id: 'i1',
      alumnoId: 'a3',
      retoId: 'rt3',
      titulo: '10 dominadas seguidas',
      obtenidaEn: addDays(hoy, -6),
    },
  ]

  const cardio: SesionCardio[] = []
  alumnos.slice(0, 6).forEach((a, i) => {
    for (let k = 0; k < 6; k++) {
      const distancia = Math.round((3 + rand() * 3 + k * 0.15) * 10) / 10
      cardio.push({
        id: `c-${a.id}-${k}`,
        alumnoId: a.id,
        fecha: addDays(hoy, -k * 4 - (i % 3)),
        tipo: k % 3 === 2 ? 'bicicleta' : 'correr',
        distanciaKm: distancia,
        duracionMin: Math.round(distancia * (6.8 - k * 0.1 + rand() * 0.6)),
        fcPromedio: Math.round(140 + rand() * 25),
      })
    }
  })

  return {
    users,
    planes,
    entrenadores,
    alumnos,
    ejercicios,
    sedes,
    mediciones,
    rutinas,
    asignaciones,
    sesionesRutina: [],
    dietas,
    horarios,
    asistencias,
    retos,
    insignias,
    cardio,
    invitaciones: [],
    avisos: [],
    avisosLeidos: [],
    auditoria: alumnos
      .filter((a) => a.entrenadorId === T1)
      .slice(0, 5)
      .map((a, i) => ({
        id: `au-${i}`,
        entrenadorId: T1,
        usuarioNombre: 'Carlos Mendoza',
        accion: 'alta_alumno' as const,
        detalle: `Alta de ${a.nombre}`,
        fecha: `${a.creadoEn}T09:00:00`,
      })),
  }
}
