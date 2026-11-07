import { apiRequest } from '@/shared/api/http'

/**
 * 1. Lấy dữ liệu KPI vĩ mô cấp trường và cơ cấu 10 đơn vị
 * GET /api/hr-manager/dashboard-stats
 */
export async function fetchHrDashboardStats(token, signal) {
  return await apiRequest('/api/hr-manager/dashboard-stats', { token, signal })
}

/**
 * 2. Lấy bảng tổng hợp kết quả thi đua (NĐ 90/2020) của 10 đơn vị cấp trường
 * GET /api/hr-manager/evaluations/all-units?year=...
 */
export async function fetchHrAllUnitsEvaluations(year, token, signal) {
  const query = year ? `?year=${year}` : ''
  return await apiRequest(`/api/hr-manager/evaluations/all-units${query}`, { token, signal })
}

/**
 * 3. Phê duyệt kết quả thi đua Cấp Trường cho 1 đơn vị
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
 * 4. Phê duyệt Cấp Trường đồng loạt cho tất cả các đơn vị hợp lệ (không vượt trần 20%)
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
 * 6. Lấy danh sách cán bộ toàn trường / theo đơn vị có phân trang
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
  return res || { content: [], totalElements: 0, totalPages: 0, number: 0 }
}

/**
 * 7. Lấy danh sách tất cả các đơn vị đào tạo, phòng ban
 * GET /api/units
 */
export async function fetchUnits(token, signal) {
  return await apiRequest('/api/units', { token, signal })
}

/**
 * 8. Lấy danh sách toàn bộ yêu cầu bổ sung lý lịch toàn trường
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
 * 10. Lấy danh sách cán bộ cận tuổi nghỉ hưu (<= 3 năm) toàn trường
 * GET /api/hr-manager/employees/retiring-soon
 */
export async function fetchRetiringSoonEmployees(token, signal) {
  return await apiRequest('/api/hr-manager/employees/retiring-soon', { token, signal })
}

