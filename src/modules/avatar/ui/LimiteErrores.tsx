import { AlertTriangle } from 'lucide-react'
import { Component, type ReactNode } from 'react'
import { Button } from '@/shared/components/ui/button'

interface Props {
  children: ReactNode
  /** Se muestra además del mensaje (p. ej. una alternativa sin 3D) */
  alternativa?: ReactNode
}

/** Captura fallos de WebGL o de carga del GLB y ofrece reintentar. */
export class LimiteErrores extends Component<Props, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div
        role="alert"
        className="flex h-full min-h-72 flex-col items-center justify-center gap-3 p-6 text-center"
      >
        <AlertTriangle className="size-8 text-destructive" aria-hidden />
        <p className="font-display text-xl font-semibold">No se pudo mostrar el modelo 3D</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          {this.state.error.message ||
            'Tu navegador no permite gráficos 3D o el archivo del modelo no se pudo cargar.'}
        </p>
        <Button variant="outline" size="sm" onClick={() => this.setState({ error: null })}>
          Reintentar
        </Button>
        {this.props.alternativa}
      </div>
    )
  }
}
