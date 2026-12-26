import { apiRequest } from '@/shared/api/http'

/**
 * Lấy danh sách cán bộ thuộc đơn vị có lọc và phân trang: GET /api/employees
 */
export async function fetchUnitEmployees({ unitId, keyword = '', profileStatus = '', page = 0, size = 15 } = {}, token, signal) {
  const params = new URLSearchParams()
  // Người kiêm Phòng TCCB xem được toàn cơ quan, nên luôn gửi đơn vị mình phụ trách
  if (unitId) params.append('unitId', String(unitId))
  if (keyword && keyword.trim()) params.append('keyword', keyword.trim())
  if (profileStatus && profileStatus.trim()) params.append('profileStatus', profileStatus.trim())
  params.append('page', String(page))
  params.append('size', String(size))

  const res = await apiRequest(`/api/employees?${params.toString()}`, { token, signal })
  return res || { content: [], totalElements: 0, totalPages: 0, number: 0 }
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
export async function fetchUnitRequests({ unitId, status = '' } = {}, token, signal) {
  const params = new URLSearchParams()
  if (unitId) params.append('unitId', String(unitId))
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

/**
 * Mở cổng chỉnh sửa hồ sơ có thời hạn: PUT /api/employees/{id}/unlock-edit
 */
export async function unlockProfileEdit(id, { days, untilDate, reason }, token, signal) {
  return await apiRequest(`/api/employees/${id}/unlock-edit`, {
    method: 'PUT',
    token,
    body: { days, untilDate, reason },
    signal,
  })
}

/**
 * Khóa cổng chỉnh sửa hồ sơ ngay lập tức: PUT /api/employees/{id}/lock-edit
 */
export async function lockProfileEdit(id, token, signal) {
  return await apiRequest(`/api/employees/${id}/lock-edit`, {
    method: 'PUT',
    token,
    signal,
  })
}

/**
 * Mở cổng chỉnh sửa hàng loạt: PUT /api/employees/bulk-unlock-edit
 */
export async function bulkUnlockProfileEdit({ employeeIds, unitId, days, untilDate, reason }, token, signal) {
  return await apiRequest(`/api/employees/bulk-unlock-edit`, {
    method: 'PUT',
    token,
    body: { employeeIds, unitId, days, untilDate, reason },
    signal,
  })
}

/**
 * Khóa cổng chỉnh sửa hàng loạt: PUT /api/employees/bulk-lock-edit
 */
export async function bulkLockProfileEdit({ employeeIds, unitId }, token, signal) {
  return await apiRequest(`/api/employees/bulk-lock-edit`, {
    method: 'PUT',
    token,
    body: { employeeIds, unitId },
    signal,
  })
}
