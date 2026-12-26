import { apiRequest } from '@/shared/api/http'
import { ApiError } from '@/shared/auth/authApi'

function sameText(left, right) {
  return String(left ?? '').trim().toLocaleLowerCase('vi') === String(right ?? '').trim().toLocaleLowerCase('vi')
}

function uniqueById(items) {
  const seen = new Set()
  const result = []
  for (const item of items) {
    if (!item?.employeeId || seen.has(item.employeeId)) continue
    seen.add(item.employeeId)
    result.push(item)
  }
  return result
}

async function searchEmployees(keyword, token, signal) {
  const params = new URLSearchParams({ keyword, size: '50' })
  const page = await apiRequest(`/api/employees?${params}`, { token, signal })
  return Array.isArray(page?.content) ? page.content : []
}

/**
 * Lấy employeeId từ phiên đăng nhập hoặc /api/auth/me (từ UserEmployeeLinks / EmployeeCode).
 */
export async function resolveEmployeeId(user, token, signal) {
  const explicitId = Number(user?.employeeId)
  if (Number.isInteger(explicitId) && explicitId > 0) return explicitId

  if (token) {
    try {
      const me = await apiRequest('/api/auth/me', { token, signal })
      const meEmpId = Number(me?.employeeId)
      if (Number.isInteger(meEmpId) && meEmpId > 0) return meEmpId
    } catch (err) {
      if (err?.name === 'AbortError') throw err
    }
  }

  const username = String(user?.username ?? '').trim()
  const fullName = String(user?.fullName ?? '').trim()
  if (!username && !fullName) {
    throw new ApiError('Tài khoản chưa có thông tin để tìm hồ sơ cá nhân.', 0)
  }

  try {
    const found = []
    if (username) found.push(...(await searchEmployees(username, token, signal)))
    if (fullName && !sameText(fullName, username)) {
      found.push(...(await searchEmployees(fullName, token, signal)))
    }

    const items = uniqueById(found)
    const byCode = items.filter((item) => sameText(item.employeeCode, username))
    if (byCode.length === 1) return byCode[0].employeeId
    if (byCode.length > 1) {
      throw new ApiError('Có nhiều hồ sơ trùng mã cán bộ.', 409)
    }

    const byName = items.filter((item) => sameText(item.birthName, fullName))
    if (byName.length === 1) return byName[0].employeeId
    if (byName.length > 1) {
      throw new ApiError('Có nhiều hồ sơ trùng họ tên. Không xác định được hồ sơ cá nhân.', 409)
    }
  } catch (err) {
    if (err?.name === 'AbortError' || err?.status === 409) throw err
  }

  return null
}

export async function getEmployee(id, token, signal) {
  const data = await apiRequest(`/api/employees/${id}`, { token, signal })
  if (!data?.employeeId) {
    throw new ApiError('Phản hồi hồ sơ không hợp lệ.', 200)
  }
  return data
}

export function updateEmployee(id, request, token, signal) {
  return apiRequest(`/api/employees/${id}`, { method: 'PUT', token, body: request, signal })
}

export async function createEmployee(request, token, signal) {
  const data = await apiRequest('/api/employees', { method: 'POST', token, body: request, signal })
  if (!data?.employeeId) {
    throw new ApiError('Phản hồi hồ sơ không hợp lệ.', 200)
  }
  return data
}

export async function uploadPortrait(id, file, token, signal) {
  const formData = new FormData()
  formData.append('file', file)

  const headers = {}
  if (token) headers.Authorization = "Bearer " + token

  let response
  try {
    response = await fetch("/api/employees/" + id + "/portrait", {
      method: 'POST',
      headers,
      body: formData,
      signal,
    })
  } catch (error) {
    if (error?.name === 'AbortError') throw error
    throw new ApiError('Không thể kết nối máy chủ để tải ảnh chân dung lên.', 0)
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
    const message = data?.detail || data?.title || 'Tải ảnh chân dung không thành công.'
    throw new ApiError(message, response.status)
  }

  return data
}

export async function deletePortrait(id, token, signal) {
  return apiRequest("/api/employees/" + id + "/portrait", {
    method: 'DELETE',
    token,
    signal,
  })
}

export async function fetchPortraitBlob(id, token, signal) {
  const headers = {}
  if (token) headers.Authorization = `Bearer ${token}`

  try {
    const response = await fetch(`/api/employees/${id}/portrait`, { headers, signal })
    if (!response.ok) return null
    const blob = await response.blob()
    if (!blob || blob.size === 0) return null
    return URL.createObjectURL(blob)
  } catch (error) {
    if (error?.name === 'AbortError') throw error
    return null
  }
}
export function submitProfile(id, token, signal) {
  return apiRequest("/api/employees/" + id + "/submit", { method: 'PUT', token, signal })
}

export function unlockProfileEdit(id, data, token, signal) {
  return apiRequest("/api/employees/" + id + "/unlock-edit", {
    method: 'PUT',
    token,
    body: data,
    signal,
  })
}

export function lockProfileEdit(id, token, signal) {
  return apiRequest("/api/employees/" + id + "/lock-edit", {
    method: 'PUT',
    token,
    signal,
  })
}