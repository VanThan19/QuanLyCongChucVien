import { Navigate, Outlet } from 'react-router-dom'
import { resolveHomePath, resolveRoles } from '@/config/roles'
import { isRolePreviewEnabled } from '@/shared/auth/rolePreview'
import { useAuth } from '@/shared/auth/useAuth'

export default function RequireRole({ allow }) {
  const { user } = useAuth()
  if (isRolePreviewEnabled()) return <Outlet />

  const roles = resolveRoles(user)
  const permitted = allow.some((code) => roles.includes(code))
  if (!permitted) return <Navigate to={resolveHomePath(user)} replace />
  return <Outlet />
}