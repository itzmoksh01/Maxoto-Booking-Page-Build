import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'

export function AdminLogin() {
  const { session, loading } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (!loading && session) {
    return <Navigate to="/admin/dashboard" replace />
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setSubmitting(false)
    if (error) setError(error.message)
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-20">
      <div className="panel-cut border border-brand-border bg-brand-surface p-8 sm:p-12">
        <h1 className="heading-brand mb-8 text-3xl text-brand-text">Admin login</h1>
        <form onSubmit={handleSubmit} className="space-y-6">
          <label className="block text-base">
            <span className="mb-1.5 block font-medium text-brand-text">Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input py-3 text-base"
            />
          </label>
          <label className="block text-base">
            <span className="mb-1.5 block font-medium text-brand-text">Password</span>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input py-3 text-base"
            />
          </label>
          {error && <p className="text-sm text-brand-danger">{error}</p>}
          <button
            type="submit"
            disabled={submitting}
            className="cut-corner w-full bg-brand-primary px-5 py-3.5 text-base font-semibold text-white hover:bg-brand-primary-hover disabled:opacity-60"
          >
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <p className="mt-5 text-sm text-brand-text-muted">
          Admin accounts are created in the Supabase dashboard — there is no public sign-up.
        </p>
      </div>
    </div>
  )
}
