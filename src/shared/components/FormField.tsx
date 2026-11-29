import { cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from 'react'
import { Label } from './ui/label'

interface Props {
  label: string
  error?: string
  hint?: string
  children: ReactNode
}

/** Etiqueta visible, error junto al campo y aria-* conectados automáticamente. */
export function FormField({ label, error, hint, children }: Props) {
  const id = useId()
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined
  const control = isValidElement(children)
    ? cloneElement(children as ReactElement<Record<string, unknown>>, {
        id,
        'aria-invalid': !!error,
        'aria-describedby': describedBy,
      })
    : children
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {control}
      {error ? (
        <p id={`${id}-err`} role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
