import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { resolveDestination } from '@/config/roles'
import { useAuth } from '@/shared/auth/useAuth'

export default function GuestOnly() {
  const { user } = useAuth()
  const location = useLocation()

  if (user) {
    return <Navigate to={resolveDestination(user, location.state?.from)} replace />
  }

  return <Outlet />
}