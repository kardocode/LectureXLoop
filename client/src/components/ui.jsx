import { LoaderCircle } from 'lucide-react'
import { Link } from 'react-router-dom'

export function Button({ as: Component = 'button', variant = 'primary', size = 'md', loading = false, className = '', children, ...props }) {
  const base = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-control px-4 font-bold transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-denim-soft disabled:cursor-not-allowed disabled:opacity-55'
  const variants = {
    primary: 'bg-denim text-white hover:bg-[#244a7a]',
    secondary: 'border border-border bg-white text-ink hover:bg-recessed',
    quiet: 'bg-transparent text-denim hover:bg-recessed',
    danger: 'border border-[#e8c9d3] bg-white text-error-rose hover:bg-[#fff7fa]',
  }
  const sizes = { sm: 'min-h-9 px-3 text-sm', md: 'min-h-10 px-4 text-sm', lg: 'min-h-12 px-5 text-base' }
  return (
    <Component className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...props}>
      {loading && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}
      {children}
    </Component>
  )
}

export function ActionLink({ to, variant = 'primary', children, className = '' }) {
  const styles = {
    primary: 'bg-denim text-white hover:bg-[#244a7a]',
    secondary: 'border border-border bg-white text-ink hover:bg-recessed',
    quiet: 'text-denim hover:bg-recessed',
  }
  return <Link className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-control px-4 text-sm font-bold transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-denim-soft ${styles[variant]} ${className}`} to={to}>{children}</Link>
}

export function FormField({ label, id, error, hint, className = '', ...inputProps }) {
  const describedBy = [hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined
  return (
    <div className={`grid gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-sm font-bold text-ink">{label}</label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={`min-h-11 w-full rounded-control border bg-white px-3.5 text-[15px] text-ink outline-none transition placeholder:text-muted/75 focus:border-denim-soft focus:ring-3 focus:ring-denim-soft/20 ${error ? 'border-error-rose' : 'border-border'}`}
        {...inputProps}
      />
      {hint && <p id={`${id}-hint`} className="text-sm leading-5 text-muted">{hint}</p>}
      {error && <p id={`${id}-error`} className="text-sm leading-5 text-error-rose" role="alert">{error}</p>}
    </div>
  )
}

export function InlineMessage({ variant = 'info', title, children, className = '' }) {
  const styles = {
    info: 'border-[#d8e5f4] bg-[#f4f8fd] text-ink',
    success: 'border-[#c8dfd2] bg-[#f5faf6] text-[#315b42]',
    warning: 'border-[#eadbb7] bg-[#fffcf4] text-[#725913]',
    error: 'border-[#ecd2db] bg-[#fff7fa] text-error-rose',
  }
  return (
    <div className={`rounded-card border px-4 py-3.5 text-sm leading-6 ${styles[variant]} ${className}`} role={variant === 'error' ? 'alert' : 'status'}>
      {title && <p className="mb-0.5 font-bold">{title}</p>}
      <div>{children}</div>
    </div>
  )
}
