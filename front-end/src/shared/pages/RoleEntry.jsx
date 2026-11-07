import { useEffect } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { resolveHomePath, resolveRoles } from '@/config/roles'
import { enableRolePreview } from '@/shared/auth/rolePreview'
import { useAuth } from '@/shared/auth/useAuth'
import HomePage from '@/shared/pages/HomePage'

export function RoleHomeRedirect() {
  const { user } = useAuth()
  const roles = resolveRoles(user)

  if (roles.length > 1) return <HomePage codes={roles} />
  if (roles.length === 1) return <Navigate to={resolveHomePath(user)} replace />
  return <HomePage codes={[]} />
}

export function ChooseRolePage() {
  const { user } = useAuth()
  const [params] = useSearchParams()
  const testing = params.get('test') === '1'
  const roles = resolveRoles(user)

  useEffect(() => {
    if (testing) enableRolePreview()
  }, [testing])

  if (!testing && roles.length <= 1) {
    return <Navigate to={resolveHomePath(user)} replace />
  }

  return <HomePage codes={testing ? undefined : roles} testing={testing} />
}