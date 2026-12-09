import {
  Activity,
  BarChart3,
  CalendarDays,
  ClipboardList,
  Dumbbell,
  History,
  Home,
  LayoutDashboard,
  MapPin,
  Salad,
  Trophy,
  Users,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
}

export const TRAINER_NAV: NavItem[] = [
  { to: '/app', label: 'Panel', icon: LayoutDashboard, end: true },
  { to: '/app/alumnos', label: 'Alumnos', icon: Users },
  { to: '/app/rutinas', label: 'Rutinas', icon: ClipboardList },
  { to: '/app/ejercicios', label: 'Ejercicios', icon: Dumbbell },
  { to: '/app/agenda', label: 'Agenda', icon: CalendarDays },
  { to: '/app/retos', label: 'Retos', icon: Trophy },
  { to: '/app/reportes', label: 'Reportes', icon: BarChart3 },
  { to: '/app/sedes', label: 'Sedes', icon: MapPin },
  { to: '/app/actividad', label: 'Actividad', icon: History },
]

/** Los cuatro principales van en la barra inferior móvil; el resto, en "Más". */
export const TRAINER_BOTTOM = ['/app', '/app/alumnos', '/app/rutinas', '/app/agenda']

export const STUDENT_NAV: NavItem[] = [
  { to: '/alumno', label: 'Inicio', icon: Home, end: true },
  { to: '/alumno/entrenamiento', label: 'Entreno', icon: Dumbbell },
  { to: '/alumno/dieta', label: 'Dieta', icon: Salad },
  { to: '/alumno/progreso', label: 'Progreso', icon: BarChart3 },
  { to: '/alumno/cardio', label: 'Cardio', icon: Activity },
]
