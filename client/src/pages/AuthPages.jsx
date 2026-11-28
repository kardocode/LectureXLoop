import { useState } from 'react'
import { ArrowLeft, BookOpenText, Eye, EyeOff } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { errorMessage } from '../services/api.js'
import { ROUTES } from '../constants.js'
import { Button, FormField, InlineMessage } from '../components/ui.jsx'

function AuthLayout({ title, description, children, footer }) {
  return <main className="grid min-h-screen bg-white md:grid-cols-[minmax(300px,0.9fr)_minmax(430px,1.1fr)]">
    <section className="hidden border-r border-border bg-recessed px-10 py-10 md:flex md:flex-col md:justify-between lg:px-16">
      <Link to={ROUTES.login} className="flex items-center gap-2 text-lg font-extrabold tracking-[-0.04em] text-ink"><BookOpenText className="size-5 text-denim" aria-hidden="true" />LectureLoop</Link>
      <div className="max-w-md pb-10"><BookOpenText className="mb-5 size-7 text-denim" strokeWidth={1.5} aria-hidden="true"/><h2 className="text-3xl font-extrabold leading-tight tracking-[-0.04em] text-ink">Study from the lectures you already have.</h2><p className="mt-4 text-[16px] leading-7 text-muted">Bring your lecture slides and recordings together with notes, flashcards, and revision.</p></div>
      <p className="text-sm text-muted">A quieter way to keep up with what you learn.</p>
    </section>
    <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-8">
      <div className="w-full max-w-[420px]">
        <Link to={ROUTES.login} className="mb-9 inline-flex items-center gap-2 text-sm font-bold text-graphite hover:text-denim md:hidden"><ArrowLeft className="size-4" aria-hidden="true"/>LectureLoop</Link>
        <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.04em] text-ink">{title}</h1>
        <p className="mt-2 mb-7 text-[15px] leading-6 text-muted">{description}</p>
        {children}
        <p className="mt-7 border-t border-border pt-5 text-center text-sm text-muted">{footer}</p>
      </div>
    </section>
  </main>
}

function AuthForm({ mode }) {
  const isRegister = mode === 'register'
  const { login, register } = useAuth()
  const navigate = useNavigate()
  const [values, setValues] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const update = (key) => (event) => setValues((current) => ({ ...current, [key]: event.target.value }))
  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (isRegister && values.name.trim().length < 2) return setError('Enter your name (at least 2 characters).')
    if (!/^\S+@\S+\.\S+$/.test(values.email)) return setError('Please enter a valid email address.')
    if (values.password.length < 8) return setError('Use a password with at least 8 characters.')
    setLoading(true)
    try {
      const payload = isRegister ? { name: values.name.trim(), email: values.email.trim(), password: values.password } : { email: values.email.trim(), password: values.password }
      await (isRegister ? register(payload) : login(payload))
      navigate(ROUTES.dashboard, { replace: true })
    } catch (requestError) {
      setError(errorMessage(requestError, isRegister ? 'Unable to create your account.' : 'Unable to log in.'))
    } finally {
      setLoading(false)
    }
  }

  return <AuthLayout title={isRegister ? 'Create your account' : 'Welcome back'} description={isRegister ? 'Keep your lecture notes and revision in one place.' : 'Log in to continue your study session.'} footer={isRegister ? <>Already have an account? <Link className="font-bold text-denim hover:underline" to={ROUTES.login}>Log in</Link></> : <>New to LectureLoop? <Link className="font-bold text-denim hover:underline" to={ROUTES.register}>Create an account</Link></>}>
    {error && <InlineMessage variant="error" className="mb-5">{error}</InlineMessage>}
    <form onSubmit={handleSubmit} className="grid gap-4" noValidate>
      {isRegister && <FormField id="name" label="Name" autoComplete="name" value={values.name} onChange={update('name')} required maxLength={80} placeholder="Your name" />}
      <FormField id="email" label="Email" type="email" autoComplete="email" value={values.email} onChange={update('email')} required maxLength={254} placeholder="you@example.com" />
      <div className="relative">
        <FormField id="password" label="Password" type={showPassword ? 'text' : 'password'} autoComplete={isRegister ? 'new-password' : 'current-password'} value={values.password} onChange={update('password')} required minLength={8} maxLength={128} hint={isRegister ? 'Use at least 8 characters.' : undefined} placeholder="At least 8 characters" />
        <button type="button" className="absolute right-3 top-[34px] grid size-8 place-items-center rounded text-muted hover:bg-recessed hover:text-ink" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} onClick={() => setShowPassword((shown) => !shown)}>{showPassword ? <EyeOff className="size-4" aria-hidden="true"/> : <Eye className="size-4" aria-hidden="true"/>}</button>
      </div>
      <Button type="submit" loading={loading} disabled={loading} size="lg" className="mt-2 w-full">{isRegister ? 'Create account' : 'Log in'}</Button>
    </form>
  </AuthLayout>
}

export function LoginPage() { return <AuthForm mode="login" /> }
export function RegisterPage() { return <AuthForm mode="register" /> }
