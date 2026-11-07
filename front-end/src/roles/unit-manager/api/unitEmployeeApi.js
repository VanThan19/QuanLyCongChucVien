import { apiRequest } from '@/shared/api/http'
import { ApiError } from '@/shared/auth/authApi'

/**
 * Lấy danh sách cán bộ thuộc đơn vị có lọc và phân trang: GET /api/employees
 */
export async function fetchUnitEmployees({ keyword = '', profileStatus = '', page = 0, size = 15 } = {}, token, signal) {
  const params = new URLSearchParams()
  if (keyword && keyword.trim()) params.append('keyword', keyword.trim())
  if (profileStatus && profileStatus.trim()) params.append('profileStatus', profileStatus.trim())
  params.append('page', String(page))
  params.append('size', String(size))

  const res = await apiRequest(`/api/employees?${params.toString()}`, { token, signal })
  return res || { content: [], totalElements: 0, totalPages: 0, number: 0 }
}

/**
 * Lấy thông tin chi tiết một cán bộ: GET /api/employees/{id}
 */
export async function fetchEmployeeDetail(id, token, signal) {
  return await apiRequest(`/api/employees/${id}`, { token, signal })
}

/**
 * Tạo cán bộ mới trong đơn vị: POST /api/employees
 */
export async function createUnitEmployee(data, token, signal) {
  return await apiRequest('/api/employees', {
    method: 'POST',
    token,
    body: data,
    signal,
  })
}

/**
 * Cập nhật thông tin cán bộ: PUT /api/employees/{id}
 */
export async function updateUnitEmployee(id, data, token, signal) {
  return await apiRequest(`/api/employees/${id}`, {
    method: 'PUT',
    token,
    body: data,
    signal,
  })
}

/**
 * Xóa mềm cán bộ: DELETE /api/employees/{id}
 */
export async function deleteUnitEmployee(id, token, signal) {
  return await apiRequest(`/api/employees/${id}`, {
    method: 'DELETE',
    token,
    signal,
  })
}

/**
 * Lấy thông tin đơn vị theo id: GET /api/units/{id}
 */
export async function fetchUnitInfo(unitId, token, signal) {
  if (!unitId) return null
  return await apiRequest(`/api/units/${unitId}`, { token, signal })
}


/**
 * Lấy danh sách yêu cầu cập nhật hồ sơ của cán bộ thuộc đơn vị: GET /api/profile-update-requests
 */
export async function fetchUnitRequests({ status = '' } = {}, token, signal) {
  const params = new URLSearchParams()
  if (status) params.append('status', status)
  const query = params.toString() ? '?' + params.toString() : ''
  const res = await apiRequest(`/api/profile-update-requests${query}`, { token, signal })
  return Array.isArray(res) ? res : []
}

/**
 * Trưởng đơn vị xét duyệt hoặc từ chối yêu cầu cập nhật hồ sơ: PUT /api/profile-update-requests/{id}/review
 */
export async function reviewUnitRequest(id, { status, reviewComment }, token, signal) {
  return await apiRequest(`/api/profile-update-requests/${id}/review`, {
    method: 'PUT',
    token,
    body: { status, reviewComment },
    signal,
  })
}
