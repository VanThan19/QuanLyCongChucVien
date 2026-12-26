export class ApiError extends Error {
  constructor(message, status, fieldErrors = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

function offlineError() {
  const error = new Error('Không thể kết nối máy chủ đăng nhập. Vui lòng thử lại.')
  error.offline = true
  return error
}

/** Phát ra khi máy chủ không còn nhận token, ví dụ sau khi mật khẩu được đặt lại. */
export const SESSION_REJECTED_EVENT = 'ccvc:session-rejected'

export async function loginRequest({ username, password }) {
  let response
  try {
    response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ username: username.trim(), password }),
      signal: AbortSignal.timeout(8000),
    })
  } catch {
    throw offlineError()
  }

  const text = await response.text()
  let data = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = null
    }
  }

  if (!response.ok) {
    if (!data && response.status >= 500) throw offlineError()
    const message = data?.detail || data?.title || 'Không thể đăng nhập. Vui lòng thử lại.'
    throw new ApiError(message, response.status)
  }

  if (!data?.accessToken || !data?.username) {
    throw new ApiError('Phản hồi đăng nhập không hợp lệ.', response.status)
  }

  return data
}

/** Trả về phiên đăng nhập mới, vì đổi mật khẩu làm token cũ hết hiệu lực. */
export async function changePasswordApi({ currentPassword, newPassword, confirmPassword }, token, signal) {
  const headers = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  }
  if (token) headers.Authorization = `Bearer ${token}`

  let response
  try {
    response = await fetch('/api/auth/change-password', {
      method: 'PUT',
      headers,
      body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      signal,
    })
  } catch (err) {
    if (err?.name === 'AbortError') throw err
    throw offlineError()
  }

  const text = await response.text()
  let data = null
  try { data = JSON.parse(text) } catch {}
  if (!response.ok) {
    const message = data?.detail || data?.title || 'Không thể đổi mật khẩu. Vui lòng thử lại.'
    throw new ApiError(message, response.status)
  }
  return data
}