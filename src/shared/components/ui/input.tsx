import {
  forwardRef,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import { cn } from '@/shared/utils/cn'
import { sanitize, type Mask } from '@/shared/utils/mask'

const field =
  'w-full rounded-md border border-input bg-surface px-3 text-sm placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-destructive'

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  /** Filtra lo que se teclea o pega (ver shared/utils/mask). */
  mask?: Mask
}

/** Teclas que `type="number"` deja pasar pero que nunca son válidas aquí (notación científica, signos). */
const TECLAS_NUM = new Set(['e', 'E', '+', '-'])

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, mask, onChange, onKeyDown, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(field, 'h-10', className)}
      onKeyDown={(e) => {
        if (props.type === 'number' && TECLAS_NUM.has(e.key)) e.preventDefault()
        onKeyDown?.(e)
      }}
      onChange={(e) => {
        if (mask) {
          const limpio = sanitize(mask, e.target.value)
          if (limpio !== e.target.value) e.target.value = limpio
        }
        onChange?.(e)
      }}
      {...props}
    />
  ),
)
Input.displayName = 'Input'

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, onChange, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(field, 'min-h-20 py-2', className)}
    onChange={(e) => {
      const limpio = sanitize('parrafo', e.target.value)
      if (limpio !== e.target.value) e.target.value = limpio
      onChange?.(e)
    }}
    {...props}
  />
))
Textarea.displayName = 'Textarea'

/** Select nativo con estilo: accesible por defecto y cómodo en móvil. */
export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <select ref={ref} className={cn(field, 'h-10 pr-8', className)} {...props}>
      {children}
    </select>
  ),
)
Select.displayName = 'Select'
