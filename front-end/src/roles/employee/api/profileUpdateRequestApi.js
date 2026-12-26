import { apiRequest } from '@/shared/api/http'
import { ApiError } from '@/shared/auth/authApi'

/**
 * Chuyển status backend → text hiển thị tiếng Việt
 */
export function toStatusText(status) {
  switch (status) {
    case 'PENDING':
      return 'Chờ duyệt'
    case 'APPROVED':
      return 'Đã duyệt'
    case 'REJECTED':
      return 'Từ chối'
    case 'CANCELLED':
      return 'Đã hủy'
    default:
      return status || 'Chờ duyệt'
  }
}

/**
 * Chuyển DTO trả về từ BE → object state của FE
 */
export function fromUpdateRequestDTO(dto) {
  let field = dto.field || ''
  let currentValue = dto.currentValue || ''
  let requestedValue = dto.requestedValue || ''

  if (dto.requestedChanges) {
    let parsed = dto.requestedChanges
    if (typeof parsed === 'string') {
      try {
        parsed = JSON.parse(parsed)
      } catch {
        // Nếu không phải chuỗi JSON thì giữ nguyên
      }
    }
    if (parsed && typeof parsed === 'object') {
      field = field || parsed.field || parsed.group || ''
      currentValue = currentValue || parsed.currentValue || parsed.oldValue || ''
      requestedValue = requestedValue || parsed.requestedValue || parsed.newValue || ''
    }
  }

  // Fallback lấy tên nhóm thông tin từ requestTitle nếu chưa có
  if (!field && dto.requestTitle) {
    field = dto.requestTitle.replace(/^Bổ sung\s*/i, '').trim()
  }

  return {
    id: dto.requestId,
    employeeId: dto.employeeId,
    employeeName: dto.employeeName || '',
    title: dto.requestTitle || `Bổ sung ${field || 'hồ sơ'}`,
    field: field || 'Thông tin khác',
    currentValue: currentValue || 'Chưa có thông tin trong hồ sơ.',
    requestedValue: requestedValue || dto.requestTitle || '',
    reason: dto.requestDescription || '',
    submittedAt: dto.createdAt ? dto.createdAt.slice(0, 10) : '',
    createdAt: dto.createdAt || '',
    status: toStatusText(dto.requestStatus),
    rawStatus: dto.requestStatus || 'PENDING',
    reviewedByName: dto.reviewedByName || '',
    reviewedAt: dto.reviewedAt ? dto.reviewedAt.slice(0, 10) : '',
    reviewerNote: dto.reviewComment || '',
  }
}

/**
 * Lấy danh sách yêu cầu cập nhật hồ sơ: GET /api/employees/{employeeId}/profile-update-requests
 */
export async function getProfileUpdateRequests(employeeId, token, signal) {
  const data = await apiRequest(`/api/employees/${employeeId}/profile-update-requests`, {
    token,
    signal,
  })
  if (!Array.isArray(data)) {
    throw new ApiError('Dữ liệu yêu cầu bổ sung không hợp lệ.', 200)
  }
  return data.map(fromUpdateRequestDTO)
}

/**
 * Gửi yêu cầu cập nhật hồ sơ: POST /api/employees/{employeeId}/profile-update-requests
 */
export async function createProfileUpdateRequest(employeeId, form, token, signal) {
  const body = {
    requestTitle: `Bổ sung ${form.field}`,
    requestDescription: form.reason?.trim() || null,
    field: form.field,
    currentValue: form.currentValue?.trim() || null,
    requestedValue: form.requestedValue?.trim() || null,
    verifyPassword: form.verifyPassword || null,
    requestedChanges: JSON.stringify({
      field: form.field,
      currentValue: form.currentValue?.trim() || null,
      requestedValue: form.requestedValue?.trim() || null,
      ...(form.data ? { data: form.data } : {}),
    }),
  }

  const data = await apiRequest(`/api/employees/${employeeId}/profile-update-requests`, {
    method: 'POST',
    token,
    body,
    signal,
  })

  if (!data?.requestId) {
    throw new ApiError('Phản hồi gửi yêu cầu không hợp lệ.', 200)
  }

  return fromUpdateRequestDTO(data)
}

/**
 * Hủy yêu cầu cập nhật đang chờ duyệt: PUT /api/profile-update-requests/{id}/cancel
 */
export async function cancelProfileUpdateRequest(id, token, signal) {
  const data = await apiRequest(`/api/profile-update-requests/${id}/cancel`, {
    method: 'PUT',
    token,
    signal,
  })
  return data ? fromUpdateRequestDTO(data) : null
}
