import { apiRequest } from '@/shared/api/http'
import { ApiError } from '@/shared/auth/authApi'

/**
 * Chuyển dữ liệu form FE → request body BE
 * FE: startMonth (YYYY-MM), endMonth (YYYY-MM), position, organization, jobDescription, notes
 * BE: fromDate (YYYY-MM-01), toDate (YYYY-MM-01), positionTitle, workingUnit, jobDescription, notes
 */
export function toWorkHistoryRequest(draft) {
  return {
    fromDate: draft.startMonth ? `${draft.startMonth}-01` : null,
    toDate: draft.endMonth ? `${draft.endMonth}-01` : null,
    positionTitle: draft.position ? draft.position.trim() : null,
    workingUnit: draft.organization ? draft.organization.trim() : null,
    jobDescription: draft.jobDescription ? draft.jobDescription.trim() : null,
    notes: draft.notes ? draft.notes.trim() : null,
  }
}

/**
 * Chuyển DTO trả về từ BE → object state của form FE
 */
export function fromWorkHistoryDTO(dto) {
  return {
    id: dto.workId,
    startMonth: dto.fromDate ? dto.fromDate.slice(0, 7) : '',
    endMonth: dto.toDate ? dto.toDate.slice(0, 7) : '',
    position: dto.positionTitle || '',
    organization: dto.workingUnit || '',
    jobDescription: dto.jobDescription || '',
    notes: dto.notes || '',
  }
}

/**
 * Lấy danh sách quá trình công tác: GET /api/employees/{employeeId}/work-histories
 */
export async function getWorkHistories(employeeId, token, signal) {
  const data = await apiRequest(`/api/employees/${employeeId}/work-histories`, {
    token,
    signal,
  })
  if (!Array.isArray(data)) {
    throw new ApiError('Dữ liệu quá trình công tác không hợp lệ.', 200)
  }
  return data.map(fromWorkHistoryDTO)
}

/**
 * Thêm mới quá trình công tác: POST /api/employees/{employeeId}/work-histories
 */
export async function createWorkHistory(employeeId, draft, token, signal) {
  const body = toWorkHistoryRequest(draft)
  const data = await apiRequest(`/api/employees/${employeeId}/work-histories`, {
    method: 'POST',
    token,
    body,
    signal,
  })
  if (!data?.workId) {
    throw new ApiError('Phản hồi thêm mới không hợp lệ.', 200)
  }
  return fromWorkHistoryDTO(data)
}

/**
 * Cập nhật quá trình công tác: PUT /api/work-histories/{id}
 */
export async function updateWorkHistory(id, draft, token, signal) {
  const body = toWorkHistoryRequest(draft)
  const data = await apiRequest(`/api/work-histories/${id}`, {
    method: 'PUT',
    token,
    body,
    signal,
  })
  if (!data?.workId) {
    throw new ApiError('Phản hồi cập nhật không hợp lệ.', 200)
  }
  return fromWorkHistoryDTO(data)
}

/**
 * Xóa quá trình công tác: DELETE /api/work-histories/{id}
 */
export async function deleteWorkHistory(id, token, signal) {
  return apiRequest(`/api/work-histories/${id}`, {
    method: 'DELETE',
    token,
    signal,
  })
}
