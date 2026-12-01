import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/render'
import { AuthProvider } from '../AuthContext'
import LoginPage from './LoginPage'

vi.mock('../api', () => ({
  authApi: { login: vi.fn(), me: vi.fn() },
}))
import { authApi } from '../api'

const setup = () =>
  renderWithProviders(
    <AuthProvider>
      <LoginPage />
    </AuthProvider>,
  )

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
  })

  it('muestra errores de validación en español', async () => {
    setup()
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByText('Escribe el correo.')).toBeInTheDocument()
    expect(screen.getByText('Escribe tu contraseña.')).toBeInTheDocument()
    expect(authApi.login).not.toHaveBeenCalled()
  })

  it('envía las credenciales cuando el formulario es válido', async () => {
    vi.mocked(authApi.login).mockResolvedValue({
      token: 't',
      user: { id: '1', nombre: 'Ana', email: 'a@b.com', rol: 'ENTRENADOR' },
    })
    setup()
    await userEvent.type(screen.getByLabelText('Correo'), 'a@b.com')
    await userEvent.type(screen.getByLabelText('Contraseña'), 'Demo1234')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    await waitFor(() => expect(authApi.login).toHaveBeenCalled())
    expect(vi.mocked(authApi.login).mock.calls[0][0]).toEqual({
      email: 'a@b.com',
      password: 'Demo1234',
    })
  })

  it('muestra el error del servidor', async () => {
    const err = Object.assign(new Error('x'), {
      isAxiosError: true,
      response: { data: { message: 'Correo o contraseña incorrectos.' } },
    })
    vi.mocked(authApi.login).mockRejectedValue(err)
    setup()
    await userEvent.type(screen.getByLabelText('Correo'), 'a@b.com')
    await userEvent.type(screen.getByLabelText('Contraseña'), 'mala')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Correo o contraseña incorrectos.')
  })
})
