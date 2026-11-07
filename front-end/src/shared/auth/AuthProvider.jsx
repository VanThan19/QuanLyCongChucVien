import { useCallback, useMemo, useState } from 'react'
import { resolveRoles } from '@/config/roles'
import { ApiError, loginRequest } from '@/shared/auth/authApi'
import { createDemoSession } from '@/shared/auth/demoSession'
import { clearRolePreview } from '@/shared/auth/rolePreview'
import { AuthContext } from '@/shared/auth/useAuth'

const STORAGE_KEY = 'ccvc.auth'
const LEGACY_KEY = 'ccvc.session'

function readStoredSession() {
  sessionStorage.removeItem(LEGACY_KEY)
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    const username = typeof parsed?.user?.username === 'string' ? parsed.user.username.trim() : ''
    if (!parsed?.token || !username) return null
    if (typeof parsed.expiresAt === 'number' && Date.now() >= parsed.expiresAt) {
      localStorage.removeItem(STORAGE_KEY)
      return null
    }
    return {
      token: parsed.token,
      tokenType: parsed.tokenType || 'Bearer',
      expiresAt: typeof parsed.expiresAt === 'number' ? parsed.expiresAt : null,
      user: {
        ...parsed.user,
        username,
        roles: resolveRoles(parsed.user),
      },
    }
  } catch {
    return null
  }
}

function sessionFromApi(data) {
  const expiresIn = Number(data.expiresIn)
  const expiresAt = Number.isFinite(expiresIn) && expiresIn > 0 ? Date.now() + expiresIn * 1000 : null
  const username = String(data.username ?? '').trim()
  return {
    token: data.accessToken,
    tokenType: data.tokenType || 'Bearer',
    expiresAt,
    user: {
      userId: data.userId ?? null,
      username,
      fullName: data.fullName ?? '',
      email: data.email ?? '',
      phone: data.phone ?? '',
      unitId: data.unitId ?? null,
      mustChangePassword: Boolean(data.mustChangePassword),
      roles: resolveRoles({ username, roles: data.roles }),
      authSource: 'api',
    },
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readStoredSession)

  const login = useCallback(async ({ username, password }) => {
    let next
    try {
      next = sessionFromApi(await loginRequest({ username, password }))
    } catch (error) {
      const useDemo = import.meta.env.DEV && error?.offline && !(error instanceof ApiError)
      if (!useDemo) {
        throw error instanceof Error ? error : new Error('Không thể đăng nhập. Vui lòng thử lại.')
      }
      next = createDemoSession(username)
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    setSession(next)
    return next
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY)
    clearRolePreview()
    setSession(null)
  }, [])

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      token: session?.token ?? null,
      login,
      logout,
    }),
    [session, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}