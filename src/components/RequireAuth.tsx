import { Navigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from '../lib/auth'

export function RequireAuth({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth()

  if (loading) {
    return <p className="p-8 text-sm text-brand-text-muted">Loading…</p>
  }

  if (!session) {
    return <Navigate to="/admin" replace />
  }

  return <>{children}</>
}
