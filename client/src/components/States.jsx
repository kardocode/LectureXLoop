import { LoaderCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from './ui.jsx'

export function LoadingState({ label = 'Loading…' }) {
  return <div className="flex min-h-32 items-center justify-center gap-2 text-sm text-muted" role="status"><LoaderCircle className="size-4 animate-spin text-denim" aria-hidden="true" />{label}</div>
}

export function LoadingPage({ label = 'Loading…' }) {
  return <main className="grid min-h-screen place-items-center bg-white px-6"><LoadingState label={label} /></main>
}

export function EmptyState({ title, description, actionTo, actionLabel, icon: Icon }) {
  return (
    <div className="py-10 text-center">
      {Icon && <Icon className="mx-auto mb-3 size-6 text-graphite" strokeWidth={1.6} aria-hidden="true" />}
      <h2 className="text-base font-extrabold text-ink">{title}</h2>
      {description && <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-muted">{description}</p>}
      {actionTo && <Link to={actionTo} className="mt-4 inline-flex rounded px-1 py-1 text-sm font-bold text-denim underline decoration-denim/35 underline-offset-4 hover:decoration-denim">{actionLabel || 'Open'}</Link>}
    </div>
  )
}

export function RequestError({ message, onRetry }) {
  return (
    <div className="rounded-card border border-[#ecd2db] bg-[#fff7fa] px-4 py-4 text-sm text-error-rose" role="alert">
      <p>{message}</p>
      {onRetry && <Button type="button" variant="secondary" size="sm" className="mt-3 border-[#e8c9d3] text-error-rose" onClick={onRetry}>Try again</Button>}
    </div>
  )
}
