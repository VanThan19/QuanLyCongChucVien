import { apiRequest } from '@/shared/api/http'
import { ApiError } from '@/shared/auth/authApi'

/**
 * Chuyển dữ liệu form FE → request body BE
 * FE: language, level, issuer, year (string)
 * BE: language, level, issuer, year (number)
 */
export function toForeignLanguageRequest(draft) {
  return {
    language: draft.language?.trim() || null,
    level: draft.level || null,
    issuer: draft.issuer?.trim() || null,
    year: draft.year ? Number(draft.year) : null,
  }
}

/**
 * Chuyển DTO trả về từ BE → object state của form FE
 */
export function fromForeignLanguageDTO(dto) {
  return {
    id: dto.languageId,
    language: dto.language || '',
    level: dto.level || '',
    issuer: dto.issuer || '',
    year: String(dto.year || ''),
  }
}

/**
 * Lấy danh sách chứng chỉ ngoại ngữ: GET /api/employees/{employeeId}/foreign-languages
 */
export async function getForeignLanguages(employeeId, token, signal) {
  const data = await apiRequest(`/api/employees/${employeeId}/foreign-languages`, {
    token,
    signal,
  })
  if (!Array.isArray(data)) {
    throw new ApiError('Dữ liệu ngoại ngữ không hợp lệ.', 200)
  }
  return data.map(fromForeignLanguageDTO)
}

/**
 * Thêm mới chứng chỉ ngoại ngữ: POST /api/employees/{employeeId}/foreign-languages
 */
export async function createForeignLanguage(employeeId, draft, token, signal) {
  const body = toForeignLanguageRequest(draft)
  const data = await apiRequest(`/api/employees/${employeeId}/foreign-languages`, {
    method: 'POST',
    token,
    body,
    signal,
  })
  if (!data?.languageId) {
    throw new ApiError('Phản hồi thêm mới không hợp lệ.', 200)
  }
  return fromForeignLanguageDTO(data)
}

/**
 * Cập nhật chứng chỉ ngoại ngữ: PUT /api/foreign-languages/{id}
 */
export async function updateForeignLanguage(id, draft, token, signal) {
  const body = toForeignLanguageRequest(draft)
  const data = await apiRequest(`/api/foreign-languages/${id}`, {
    method: 'PUT',
    token,
    body,
    signal,
  })
  if (!data?.languageId) {
    throw new ApiError('Phản hồi cập nhật không hợp lệ.', 200)
  }
  return fromForeignLanguageDTO(data)
}

/**
 * Xóa chứng chỉ ngoại ngữ: DELETE /api/foreign-languages/{id}
 */
export async function deleteForeignLanguage(id, token, signal) {
  return apiRequest(`/api/foreign-languages/${id}`, {
    method: 'DELETE',
    token,
    signal,
  })
}
