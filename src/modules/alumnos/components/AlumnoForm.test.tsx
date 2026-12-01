import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/render'
import { AlumnoForm } from './AlumnoForm'

vi.mock('../api', () => ({ alumnosApi: { emailDisponible: vi.fn() } }))
import { alumnosApi } from '../api'

describe('AlumnoForm', () => {
  const onSubmit = vi.fn()
  beforeEach(() => vi.clearAllMocks())
  const setup = () => renderWithProviders(<AlumnoForm onSubmit={onSubmit} onCancel={() => {}} />)

  it('el celular solo admite dígitos y el nombre no admite números', async () => {
    setup()
    const cel = screen.getByLabelText(/Celular/)
    await userEvent.type(cel, 'ab09-91 23x4567')
    expect(cel).toHaveValue('0991234567')
    const nombre = screen.getByLabelText(/Nombre/)
    await userEvent.type(nombre, 'Ana 3 María')
    expect(nombre).toHaveValue('Ana María')
  })

  it('valida los campos obligatorios', async () => {
    setup()
    await userEvent.click(screen.getByRole('button', { name: 'Crear alumno' }))
    expect(await screen.findByText('El nombre: mínimo 3 caracteres.')).toBeInTheDocument()
    expect(screen.getByText('Escribe el correo.')).toBeInTheDocument()
    expect(screen.getByText('Elige un objetivo.')).toBeInTheDocument()
    expect(screen.getByText('Elige el sexo.')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('avisa si el correo ya existe al salir del campo', async () => {
    vi.mocked(alumnosApi.emailDisponible).mockResolvedValue({ disponible: false })
    setup()
    await userEvent.type(screen.getByLabelText('Correo'), 'repetido@correo.com')
    await userEvent.tab()
    expect(
      await screen.findByText('Ya hay un alumno o usuario con este correo.'),
    ).toBeInTheDocument()
  })

  it('envía los datos válidos', async () => {
    vi.mocked(alumnosApi.emailDisponible).mockResolvedValue({ disponible: true })
    setup()
    await userEvent.type(screen.getByLabelText('Nombre completo'), 'Ana Torres')
    await userEvent.type(screen.getByLabelText('Correo'), 'ana@correo.com')
    await userEvent.selectOptions(screen.getByLabelText('Sexo'), 'mujer')
    await userEvent.selectOptions(screen.getByLabelText('Objetivo'), 'tonificar')
    await userEvent.click(screen.getByRole('button', { name: 'Crear alumno' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalled())
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      nombre: 'Ana Torres',
      email: 'ana@correo.com',
      objetivo: 'tonificar',
    })
  })
})
