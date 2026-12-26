import { useCallback, useEffect, useMemo, useState } from 'react'
import { resolveRoles } from '@/config/roles'
import { ApiError, loginRequest, SESSION_REJECTED_EVENT } from '@/shared/auth/authApi'
import { createDemoSession } from '@/shared/auth/demoSession'
import { clearRolePreview } from '@/shared/auth/rolePreview'
import { AuthContext } from '@/shared/auth/useAuth'

const STORAGE_KEY = 'ccvc.session'
const IDLE_TIMEOUT_MS = 30 * 60 * 1000 // Hết hạn sau 30 phút không thao tác

function readStoredSession() {
  // Dọn dẹp triệt để token cũ trong localStorage
  try {
    localStorage.removeItem('ccvc.auth')
    localStorage.removeItem('ccvc.session')
  } catch {}

  try {
    // Chỉ đọc từ sessionStorage: tắt trình duyệt / tắt máy sẽ bị xoá ngay lập tức
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    const username = typeof parsed?.user?.username === 'string' ? parsed.user.username.trim() : ''
    if (!parsed?.token || !username) return null

    const now = Date.now()
    // Kiểm tra hết hạn token JWT
    if (typeof parsed.expiresAt === 'number' && now >= parsed.expiresAt) {
      sessionStorage.removeItem(STORAGE_KEY)
      return null
    }

    // Kiểm tra thời gian không hoạt động (idle timeout - đề phòng Chrome phục hồi tab khi mở lại)
    if (typeof parsed.lastActiveAt === 'number' && now - parsed.lastActiveAt >= IDLE_TIMEOUT_MS) {
      sessionStorage.removeItem(STORAGE_KEY)
      return null
    }

    return {
      token: parsed.token,
      tokenType: parsed.tokenType || 'Bearer',
      expiresAt: typeof parsed.expiresAt === 'number' ? parsed.expiresAt : null,
      lastActiveAt: now,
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
    lastActiveAt: Date.now(),
    user: {
      userId: data.userId ?? null,
      employeeId: data.employeeId ?? null,
      username,
      fullName: data.fullName ?? '',
      email: data.email ?? '',
      phone: data.phone ?? '',
      unitId: data.unitId ?? null,
      mustChangePassword: Boolean(data.mustChangePassword),
      roles: resolveRoles({ username, roles: data.roles }),
      authSource: 'api',
      createdAt: data.createdAt ?? null,
      lastLoginAt: data.lastLoginAt ?? null,
      active: data.active ?? true,
    },
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readStoredSession)
  const [sessionNotice, setSessionNotice] = useState('')

  // Cập nhật timestamp hoạt động để chống treo phiên quá lâu
  const updateActivity = useCallback(() => {
    if (!session) return
    const now = Date.now()
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        parsed.lastActiveAt = now
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(parsed))
      }
    } catch {}
  }, [session])

  // Lắng nghe thao tác chuột / bàn phím định kỳ cập nhật hoạt động (giãn cách tối thiểu 1 phút)
  useEffect(() => {
    if (!session) return
    let lastStamp = Date.now()
    const handleUserActivity = () => {
      const now = Date.now()
      if (now - lastStamp > 60000) {
        lastStamp = now
        updateActivity()
      }
    }
    window.addEventListener('click', handleUserActivity)
    window.addEventListener('keydown', handleUserActivity)
    return () => {
      window.removeEventListener('click', handleUserActivity)
      window.removeEventListener('keydown', handleUserActivity)
    }
  }, [session, updateActivity])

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
    next.lastActiveAt = Date.now()
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    // Xoá sạch mọi tàn dư trong localStorage
    try {
      localStorage.removeItem('ccvc.auth')
      localStorage.removeItem('ccvc.session')
    } catch {}
    setSession(next)
    setSessionNotice('')
    return next
  }, [])

  const logout = useCallback(() => {
    setSessionNotice('')
    sessionStorage.removeItem(STORAGE_KEY)
    try {
      localStorage.removeItem('ccvc.auth')
      localStorage.removeItem('ccvc.session')
    } catch {}
    clearRolePreview()
    setSession(null)
  }, [])

  // Máy chủ từ chối token đang dùng thì về trang đăng nhập. Token khác là của yêu cầu gửi trước khi đổi phiên, bỏ qua
  const token = session?.token ?? null
  useEffect(() => {
    if (!token) return undefined
    const handleRejected = (event) => {
      if (event.detail !== token) return
      logout()
      setSessionNotice('Phiên đăng nhập không còn hiệu lực. Vui lòng đăng nhập lại.')
    }
    window.addEventListener(SESSION_REJECTED_EVENT, handleRejected)
    return () => window.removeEventListener(SESSION_REJECTED_EVENT, handleRejected)
  }, [token, logout])

  // Đổi mật khẩu xong thì dùng tiếp bằng phiên mới mà không phải đăng nhập lại
  const markPasswordChanged = useCallback((data) => {
    const next = sessionFromApi(data)
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    setSession(next)
  }, [])

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      token,
      sessionNotice,
      login,
      logout,
      markPasswordChanged,
    }),
    [session, token, sessionNotice, login, logout, markPasswordChanged],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}