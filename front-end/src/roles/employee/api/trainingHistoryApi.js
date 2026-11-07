import { apiRequest } from '@/shared/api/http'
import { ApiError } from '@/shared/auth/authApi'

/**
 * Chuyển dữ liệu form FE → request body BE
 * FE: startMonth (YYYY-MM), endMonth (YYYY-MM), trainingForm, credential
 * BE: fromDate (YYYY-MM-DD), toDate (YYYY-MM-DD), trainingType, certificate
 */
export function toTrainingHistoryRequest(draft) {
  return {
    schoolName: draft.schoolName ? draft.schoolName.trim() : null,
    major: draft.major ? draft.major.trim() : null,
    fromDate: draft.startMonth ? `${draft.startMonth}-01` : null,
    toDate: draft.endMonth ? `${draft.endMonth}-01` : null,
    trainingType: draft.trainingForm || null,
    certificate: draft.credential ? draft.credential.trim() : null,
    notes: draft.notes ? draft.notes.trim() : null,
  }
}

/**
 * Chuyển DTO trả về từ BE → object state của form
 */
export function fromTrainingHistoryDTO(dto) {
  return {
    id: dto.trainingId,
    schoolName: dto.schoolName || '',
    major: dto.major || '',
    startMonth: dto.fromDate ? dto.fromDate.slice(0, 7) : '',
    endMonth: dto.toDate ? dto.toDate.slice(0, 7) : '',
    trainingForm: dto.trainingType || '',
    credential: dto.certificate || '',
    notes: dto.notes || '',
  }
}

/**
 * Lấy danh sách quá trình đào tạo: GET /api/employees/{employeeId}/training-histories
 */
export async function getTrainingHistories(employeeId, token, signal) {
  const data = await apiRequest(`/api/employees/${employeeId}/training-histories`, {
    token,
    signal,
  })
  if (!Array.isArray(data)) {
    throw new ApiError('Dữ liệu quá trình đào tạo không hợp lệ.', 200)
  }
  return data.map(fromTrainingHistoryDTO)
}

/**
 * Thêm mới quá trình đào tạo: POST /api/employees/{employeeId}/training-histories
 */
export async function createTrainingHistory(employeeId, draft, token, signal) {
  const body = toTrainingHistoryRequest(draft)
  const data = await apiRequest(`/api/employees/${employeeId}/training-histories`, {
    method: 'POST',
    token,
    body,
    signal,
  })
  if (!data?.trainingId) {
    throw new ApiError('Phản hồi thêm mới không hợp lệ.', 200)
  }
  return fromTrainingHistoryDTO(data)
}

/**
 * Cập nhật quá trình đào tạo: PUT /api/training-histories/{id}
 */
export async function updateTrainingHistory(id, draft, token, signal) {
  const body = toTrainingHistoryRequest(draft)
  const data = await apiRequest(`/api/training-histories/${id}`, {
    method: 'PUT',
    token,
    body,
    signal,
  })
  if (!data?.trainingId) {
    throw new ApiError('Phản hồi cập nhật không hợp lệ.', 200)
  }
  return fromTrainingHistoryDTO(data)
}

/**
 * Xóa quá trình đào tạo: DELETE /api/training-histories/{id}
 */
export async function deleteTrainingHistory(id, token, signal) {
  return apiRequest(`/api/training-histories/${id}`, {
    method: 'DELETE',
    token,
    signal,
  })
}

