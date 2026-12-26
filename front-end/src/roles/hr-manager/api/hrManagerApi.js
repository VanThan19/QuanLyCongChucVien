import { apiRequest } from '@/shared/api/http'

/**
 * 1. Lấy dữ liệu KPI vĩ mô cấp cơ quan và cơ cấu 10 đơn vị
 * GET /api/hr-manager/dashboard-stats
 */
export async function fetchHrDashboardStats(token, signal) {
  return await apiRequest('/api/hr-manager/dashboard-stats', { token, signal })
}

/**
 * 2. Lấy bảng tổng hợp kết quả thi đua (NĐ 90/2020) của 10 đơn vị cấp cơ quan
 * GET /api/hr-manager/evaluations/all-units?year=...
 */
export async function fetchHrAllUnitsEvaluations(year, token, signal) {
  const query = year ? `?year=${year}` : ''
  return await apiRequest(`/api/hr-manager/evaluations/all-units${query}`, { token, signal })
}

/**
 * 3. Phê duyệt kết quả thi đua Cấp Cơ Quan cho 1 đơn vị
 * POST /api/hr-manager/evaluations/approve-unit?unitId=...&year=...
 */
export async function approveUnitEvaluation(unitId, year, token, signal) {
  const params = new URLSearchParams({ unitId: String(unitId) })
  if (year) params.append('year', String(year))
  return await apiRequest(`/api/hr-manager/evaluations/approve-unit?${params.toString()}`, {
    method: 'POST',
    token,
    signal,
  })
}

/**
 * 4. Phê duyệt Cấp Cơ Quan đồng loạt cho tất cả các đơn vị hợp lệ (không vượt trần 20%)
 * POST /api/hr-manager/evaluations/approve-all?year=...
 */
export async function approveAllUnitsEvaluation(year, token, signal) {
  const query = year ? `?year=${year}` : ''
  return await apiRequest(`/api/hr-manager/evaluations/approve-all${query}`, {
    method: 'POST',
    token,
    signal,
  })
}

/**
 * 4B. Xem chi tiết bảng đánh giá thi đua từng cán bộ của 1 đơn vị
 * GET /api/hr-manager/evaluations/unit-detail?unitId=...&year=...
 */
export async function fetchHrUnitEvaluationDetail(unitId, year, token, signal) {
  const params = new URLSearchParams({ unitId: String(unitId) })
  if (year) params.append('year', String(year))
  return await apiRequest(`/api/hr-manager/evaluations/unit-detail?${params.toString()}`, { token, signal })
}

/**
 * Phòng TCCB xếp loại trưởng đơn vị trên bảng đánh giá đã gửi lên
 * POST /api/hr-manager/evaluations/rate-leader
 */
export async function rateUnitLeader({ employeeId, year, classification, note, generalScore, resultScore }, token, signal) {
  return await apiRequest('/api/hr-manager/evaluations/rate-leader', {
    method: 'POST',
    token,
    body: { employeeId, evaluationYear: year, classification, note, generalScore, resultScore },
    signal,
  })
}

/**
 * 4C. Phòng TCCB lưu ghi chú thẩm định trên bảng đánh giá đơn vị
 * POST /api/hr-manager/evaluations/note?unitId=...&year=...
 */
export async function saveHrUnitEvaluationNote(unitId, year, note, token, signal) {
  const params = new URLSearchParams({ unitId: String(unitId) })
  if (year) params.append('year', String(year))
  return await apiRequest(`/api/hr-manager/evaluations/note?${params.toString()}`, {
    method: 'POST',
    token,
    body: { note },
    signal,
  })
}

/**
 * 4D. Phòng TCCB trả về bảng đánh giá của đơn vị (REJECTED) kèm lý do & góp ý
 * POST /api/hr-manager/evaluations/reject-unit?unitId=...&year=...
 */
export async function rejectUnitEvaluation(unitId, year, note, token, signal) {
  const params = new URLSearchParams({ unitId: String(unitId) })
  if (year) params.append('year', String(year))
  return await apiRequest(`/api/hr-manager/evaluations/reject-unit?${params.toString()}`, {
    method: 'POST',
    token,
    body: { note },
    signal,
  })
}

/**
 * 5. Điều chuyển cán bộ sang đơn vị công tác mới
 * POST /api/hr-manager/employees/transfer
 */
export async function transferEmployee(transferData, token, signal) {
  return await apiRequest('/api/hr-manager/employees/transfer', {
    method: 'POST',
    token,
    body: transferData,
    signal,
  })
}

/**
 * 6. Lấy danh sách cán bộ toàn cơ quan / theo đơn vị có phân trang
 * GET /api/employees
 */
export async function fetchEmployees({ keyword = '', unitId = '', profileStatus = '', page = 0, size = 15 } = {}, token, signal) {
  const params = new URLSearchParams()
  if (keyword && keyword.trim()) params.append('keyword', keyword.trim())
  if (unitId) params.append('unitId', String(unitId))
  if (profileStatus && profileStatus.trim()) params.append('profileStatus', profileStatus.trim())
  params.append('page', String(page))
  params.append('size', String(size))

  const res = await apiRequest(`/api/employees?${params.toString()}`, { token, signal })
  if (!res) return { content: [], totalElements: 0, totalPages: 0, number: 0 }
  const pageMeta = res.page || res
  return {
    ...res,
    content: res.content || [],
    totalElements: pageMeta.totalElements ?? res.totalElements ?? (res.content?.length || 0),
    totalPages: pageMeta.totalPages ?? res.totalPages ?? 1,
    number: pageMeta.number ?? res.number ?? 0,
  }
}

/**
 * 7. Lấy danh sách tất cả các đơn vị đào tạo, phòng ban
 * GET /api/units
 */
export async function fetchUnits(token, signal) {
  return await apiRequest('/api/units', { token, signal })
}

/**
 * 8. Lấy danh sách toàn bộ yêu cầu bổ sung lý lịch toàn cơ quan
 * GET /api/profile-update-requests
 */
export async function fetchProfileRequests({ status = '' } = {}, token, signal) {
  const query = status && status !== 'ALL' ? `?status=${status}` : ''
  return await apiRequest(`/api/profile-update-requests${query}`, { token, signal })
}

/**
 * 9. Phê duyệt hoặc từ chối yêu cầu bổ sung lý lịch
 * PUT /api/profile-update-requests/{id}/review
 */
export async function reviewProfileRequest(requestId, reviewData, token, signal) {
  return await apiRequest(`/api/profile-update-requests/${requestId}/review`, {
    method: 'PUT',
    token,
    body: reviewData,
    signal,
  })
}

/**
 * 10. Tạo hồ sơ cán bộ mới: POST /api/employees
 */
export async function createEmployeeProfile(data, token, signal) {
  return await apiRequest('/api/employees', {
    method: 'POST',
    token,
    body: data,
    signal,
  })
}

/**
 * 11. Cập nhật thông tin hồ sơ cán bộ: PUT /api/employees/{id}
 */
export async function updateEmployeeProfile(employeeId, data, token, signal) {
  return await apiRequest(`/api/employees/${employeeId}`, {
    method: 'PUT',
    token,
    body: data,
    signal,
  })
}

/**
 * 12. Xóa mềm hồ sơ cán bộ: DELETE /api/employees/{id}
 */
export async function deleteEmployeeProfile(employeeId, token, signal) {
  return await apiRequest(`/api/employees/${employeeId}`, {
    method: 'DELETE',
    token,
    signal,
  })
}

/**
 * Khôi phục hồ sơ đã xóa theo mã cán bộ, hồ sơ về bản nháp: PUT /api/employees/restore
 */
export async function restoreEmployeeProfile(employeeCode, token, signal) {
  return await apiRequest(`/api/employees/restore?employeeCode=${encodeURIComponent(employeeCode)}`, {
    method: 'PUT',
    token,
    signal,
  })
}

/**
 * Nộp hồ sơ thẩm tra thay cán bộ (DRAFT/REJECTED -> PENDING): PUT /api/employees/{id}/submit
 */
export async function submitEmployeeProfile(employeeId, token, signal) {
  return await apiRequest(`/api/employees/${employeeId}/submit`, {
    method: 'PUT',
    token,
    signal,
  })
}

/**
 * 13. Phê duyệt hồ sơ 2C chính thức (PENDING -> APPROVED): PUT /api/employees/{id}/approve
 */
export async function approveEmployeeProfile(employeeId, token, signal) {
  return await apiRequest(`/api/employees/${employeeId}/approve`, {
    method: 'PUT',
    token,
    signal,
  })
}

/**
 * 14. Từ chối hồ sơ 2C thẩm tra (PENDING -> REJECTED): PUT /api/employees/{id}/reject
 */
export async function rejectEmployeeProfile(employeeId, reason, token, signal) {
  const query = reason && reason.trim() ? `?reason=${encodeURIComponent(reason.trim())}` : ''
  return await apiRequest(`/api/employees/${employeeId}/reject${query}`, {
    method: 'PUT',
    token,
    signal,
  })
}

/**
 * 10. Lấy danh sách cán bộ cận tuổi nghỉ hưu (<= 3 năm) toàn cơ quan
 * GET /api/hr-manager/employees/retiring-soon
 */
export async function fetchRetiringSoonEmployees(token, signal) {
  return await apiRequest('/api/hr-manager/employees/retiring-soon', { token, signal })
}


export async function separateEmployee(body, token) {
  return await apiRequest('/api/hr-manager/employees/separate', { method: 'POST', token, body })
}

export async function fetchSeparatedEmployees(token, signal) {
  return await apiRequest('/api/hr-manager/employees/separated', { token, signal })
}

export async function finalApproveUnit(unitId, year, token) {
  return await apiRequest(`/api/hr-manager/evaluations/final-approve?unitId=${unitId}&year=${year}`, { method: 'POST', token })
}

export async function finalApproveAll(year, token) {
  return await apiRequest(`/api/hr-manager/evaluations/final-approve-all?year=${year}`, { method: 'POST', token })
}

export async function finalRejectUnit(unitId, year, reason, token) {
  const query = new URLSearchParams({ unitId, year, reason })
  return await apiRequest(`/api/hr-manager/evaluations/final-reject?${query}`, { method: 'POST', token })
}
