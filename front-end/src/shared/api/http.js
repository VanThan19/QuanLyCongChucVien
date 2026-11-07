import { ApiError } from '@/shared/auth/authApi'

export async function apiRequest(path, { method = 'GET', token, body, signal } = {}) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let response
  try {
    response = await fetch(path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    })
  } catch (error) {
    if (error?.name === 'AbortError') throw error
    throw new ApiError('Không thể kết nối máy chủ. Vui lòng thử lại.', 0)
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
    const message = data?.detail || data?.title || 'Yêu cầu không thành công. Vui lòng thử lại.'
    const fieldErrors =
      data?.fieldErrors && typeof data.fieldErrors === 'object' ? data.fieldErrors : null
    throw new ApiError(message, response.status, fieldErrors)
  }

  return data
}
