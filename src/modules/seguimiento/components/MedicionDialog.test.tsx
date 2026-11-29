import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/render'
import { MedicionDialog } from './MedicionDialog'

describe('MedicionDialog', () => {
  it('calcula el IMC automáticamente al escribir peso y estatura', async () => {
    renderWithProviders(<MedicionDialog alumnoId="a1" open onOpenChange={() => {}} />)
    await userEvent.type(screen.getByLabelText('Peso (kg)'), '70')
    await userEvent.type(screen.getByLabelText('Estatura (cm)'), '175')
    expect(await screen.findByText('22.9')).toBeInTheDocument()
    expect(screen.getByText('Normal')).toBeInTheDocument()
  })

  it('rechaza valores fuera de rango', async () => {
    renderWithProviders(<MedicionDialog alumnoId="a1" open onOpenChange={() => {}} />)
    await userEvent.type(screen.getByLabelText('Peso (kg)'), '5')
    await userEvent.type(screen.getByLabelText('Estatura (cm)'), '175')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar medición' }))
    expect(await screen.findByText('El peso: mínimo 20.')).toBeInTheDocument()
  })
})
