import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import type { Usuario } from '@/shared/types/common'

let mockUser: Usuario | null = null
vi.mock('../AuthContext', () => ({
  useAuth: () => ({ user: mockUser, loading: false }),
  HOME_BY_ROL: { ENTRENADOR: '/app', ALUMNO: '/alumno', ADMIN: '/admin' },
}))
import { RequireRole } from './RequireRole'

const app = () =>
  render(
    <MemoryRouter initialEntries={['/app']}>
      <Routes>
        <Route path="/login" element={<p>pantalla login</p>} />
        <Route path="/alumno" element={<p>portal alumno</p>} />
        <Route path="/pago" element={<p>pantalla pago</p>} />
        <Route element={<RequireRole role="ENTRENADOR" />}>
          <Route path="/app" element={<p>panel entrenador</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )

describe('RequireRole', () => {
  it('sin sesión redirige a /login', () => {
    mockUser = null
    app()
    expect(screen.getByText('pantalla login')).toBeInTheDocument()
  })
  it('con el rol correcto muestra la ruta', () => {
    mockUser = { id: '1', nombre: 'C', email: 'c@c.com', rol: 'ENTRENADOR' }
    app()
    expect(screen.getByText('panel entrenador')).toBeInTheDocument()
  })
  it('con otro rol redirige a su propio inicio', () => {
    mockUser = { id: '2', nombre: 'A', email: 'a@a.com', rol: 'ALUMNO', alumnoId: 'a1' }
    app()
    expect(screen.getByText('portal alumno')).toBeInTheDocument()
  })
  it.each(['pendiente_pago', 'por_verificar', 'suspendido'] as const)(
    'entrenador %s es enviado a /pago',
    (estado) => {
      mockUser = { id: '1', nombre: 'C', email: 'c@c.com', rol: 'ENTRENADOR', estado }
      app()
      expect(screen.getByText('pantalla pago')).toBeInTheDocument()
    },
  )
  it('entrenador activo entra al panel', () => {
    mockUser = { id: '1', nombre: 'C', email: 'c@c.com', rol: 'ENTRENADOR', estado: 'activo' }
    app()
    expect(screen.getByText('panel entrenador')).toBeInTheDocument()
  })
})
