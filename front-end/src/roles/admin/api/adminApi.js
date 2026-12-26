import { apiRequest } from '@/shared/api/http'

/**
 * Lấy các chỉ số KPI hạ tầng hệ thống
 * GET /api/admin/dashboard-stats
 */
export async function fetchAdminDashboardStats(token, signal) {
  return await apiRequest('/api/admin/dashboard-stats', { token, signal })
}

/**
 * Lấy danh sách người dùng có lọc
 * GET /api/admin/users
 */
export async function fetchUsers({ keyword = '', unitId = '', roleCode = '' } = {}, token, signal) {
  const params = new URLSearchParams()
  if (keyword && keyword.trim()) params.append('keyword', keyword.trim())
  if (unitId) params.append('unitId', String(unitId))
  if (roleCode && roleCode.trim()) params.append('roleCode', roleCode.trim())

  const query = params.toString() ? `?${params.toString()}` : ''
  return await apiRequest(`/api/admin/users${query}`, { token, signal })
}

/**
 * Tạo mới tài khoản người dùng
 * POST /api/admin/users
 */
export async function createUser(data, token, signal) {
  return await apiRequest('/api/admin/users', {
    method: 'POST',
    token,
    body: data,
    signal,
  })
}

/**
 * Cập nhật thông tin và vai trò người dùng
 * PUT /api/admin/users/{userId}
 */
export async function updateUser(userId, data, token, signal) {
  return await apiRequest(`/api/admin/users/${userId}`, {
    method: 'PUT',
    token,
    body: data,
    signal,
  })
}

const LINKABLE_LIMIT = 10

/**
 * Tìm hồ sơ cán bộ chưa có tài khoản để nối, máy chủ trả tối đa 10 hồ sơ
 * GET /api/admin/linkable-profiles
 */
export async function searchLinkableProfiles(keyword, token, signal) {
  const params = new URLSearchParams({ keyword })
  const items = await apiRequest(`/api/admin/linkable-profiles?${params}`, { token, signal })
  return { items, hasMore: items.length >= LINKABLE_LIMIT }
}

/**
 * Reset mật khẩu cho người dùng
 * POST /api/admin/users/{userId}/reset-password
 */
export async function resetPassword(userId, newPassword, token, signal) {
  return await apiRequest(`/api/admin/users/${userId}/reset-password`, {
    method: 'POST',
    token,
    body: { newPassword },
    signal,
  })
}

/**
 * Khóa hoặc mở khóa tài khoản
 * POST /api/admin/users/{userId}/toggle-status
 */
export async function toggleUserStatus(userId, token, signal) {
  return await apiRequest(`/api/admin/users/${userId}/toggle-status`, {
    method: 'POST',
    token,
    signal,
  })
}

/**
 * Lấy danh sách tất cả các đơn vị phòng ban
 * GET /api/admin/units
 */
export async function fetchAdminUnits(token, signal) {
  return await apiRequest('/api/admin/units', { token, signal })
}

/**
 * Tạo mới đơn vị phòng ban
 * POST /api/admin/units
 */
export async function createUnit(data, token, signal) {
  return await apiRequest('/api/admin/units', {
    method: 'POST',
    token,
    body: data,
    signal,
  })
}

/**
 * Cập nhật thông tin đơn vị phòng ban
 * PUT /api/admin/units/{unitId}
 */
export async function updateUnit(unitId, data, token, signal) {
  return await apiRequest(`/api/admin/units/${unitId}`, {
    method: 'PUT',
    token,
    body: data,
    signal,
  })
}

/**
 * Lấy danh mục các vai trò trong hệ thống
 * GET /api/admin/roles
 */
export async function fetchRoles(token, signal) {
  return await apiRequest('/api/admin/roles', { token, signal })
}


/** Sao lưu CSDL ngay: POST /api/admin/backup */
export async function backupDatabase(token) {
  return await apiRequest('/api/admin/backup', { method: 'POST', token })
}
