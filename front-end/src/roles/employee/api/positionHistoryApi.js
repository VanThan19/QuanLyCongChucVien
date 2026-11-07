import { apiRequest } from '@/shared/api/http'
import { ApiError } from '@/shared/auth/authApi'

/**
 * Chuyển dữ liệu form FE → request body BE
 * FE: position, organization, fromDate, toDate, decisionNumber, decisionDate, notes
 * BE: positionTitle, unitName, fromDate, toDate, decisionNumber, decisionDate, notes
 */
export function toPositionHistoryRequest(draft) {
  return {
    positionTitle: draft.position ? draft.position.trim() : null,
    unitName: draft.organization ? draft.organization.trim() : null,
    fromDate: draft.fromDate || null,
    toDate: draft.toDate || null,
    decisionNumber: draft.decisionNumber ? draft.decisionNumber.trim() : null,
    decisionDate: draft.decisionDate || null,
    notes: draft.notes ? draft.notes.trim() : null,
  }
}

/**
 * Chuyển DTO trả về từ BE → object state của form FE
 */
export function fromPositionHistoryDTO(dto) {
  return {
    id: dto.positionHistoryId,
    position: dto.positionTitle || '',
    organization: dto.unitName || '',
    fromDate: dto.fromDate || '',
    toDate: dto.toDate || '',
    decisionNumber: dto.decisionNumber || '',
    decisionDate: dto.decisionDate || '',
    notes: dto.notes || '',
  }
}

/**
 * Lấy danh sách lịch sử chức vụ: GET /api/employees/{employeeId}/position-histories
 */
export async function getPositionHistories(employeeId, token, signal) {
  const data = await apiRequest(`/api/employees/${employeeId}/position-histories`, {
    token,
    signal,
  })
  if (!Array.isArray(data)) {
    throw new ApiError('Dữ liệu lịch sử chức vụ không hợp lệ.', 200)
  }
  return data.map(fromPositionHistoryDTO)
}

/**
 * Thêm mới lịch sử chức vụ: POST /api/employees/{employeeId}/position-histories
 */
export async function createPositionHistory(employeeId, draft, token, signal) {
  const body = toPositionHistoryRequest(draft)
  const data = await apiRequest(`/api/employees/${employeeId}/position-histories`, {
    method: 'POST',
    token,
    body,
    signal,
  })
  if (!data?.positionHistoryId) {
    throw new ApiError('Phản hồi thêm mới không hợp lệ.', 200)
  }
  return fromPositionHistoryDTO(data)
}

/**
 * Cập nhật lịch sử chức vụ: PUT /api/position-histories/{id}
 */
export async function updatePositionHistory(id, draft, token, signal) {
  const body = toPositionHistoryRequest(draft)
  const data = await apiRequest(`/api/position-histories/${id}`, {
    method: 'PUT',
    token,
    body,
    signal,
  })
  if (!data?.positionHistoryId) {
    throw new ApiError('Phản hồi cập nhật không hợp lệ.', 200)
  }
  return fromPositionHistoryDTO(data)
}

/**
 * Xóa lịch sử chức vụ: DELETE /api/position-histories/{id}
 */
export async function deletePositionHistory(id, token, signal) {
  return apiRequest(`/api/position-histories/${id}`, {
    method: 'DELETE',
    token,
    signal,
  })
}
