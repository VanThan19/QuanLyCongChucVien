import { apiRequest } from '@/shared/api/http'
import { ApiError } from '@/shared/auth/authApi'

export function toFamilyRelationRequest(draft) {
  const year = draft.birthYear ? Number(draft.birthYear) : null
  return {
    relationship: draft.relation ? draft.relation.trim() : null,
    fullName: draft.fullName ? draft.fullName.trim() : '',
    yearOfBirth: Number.isInteger(year) ? year : null,
    occupation: draft.occupation ? draft.occupation.trim() : null,
    workplace: draft.workplace ? draft.workplace.trim() : null,
    address: draft.address ? draft.address.trim() : null,
    details: draft.details ? draft.details.trim() : null,
    side: draft.groupId === 'spouse' ? 'SPOUSE' : 'SELF',
  }
}

export function fromFamilyRelationDTO(dto) {
  return {
    id: dto.relationId,
    groupId: dto.side === 'SPOUSE' ? 'spouse' : 'self',
    relation: dto.relationship || '',
    fullName: dto.fullName || '',
    birthYear: dto.yearOfBirth ? String(dto.yearOfBirth) : '',
    details: dto.details || '',
    occupation: dto.occupation || '',
    workplace: dto.workplace || '',
    address: dto.address || '',
  }
}

/**
 * Lấy danh sách quan hệ gia đình của cán bộ: GET /api/employees/{employeeId}/family-relations
 */
export async function getFamilyRelations(employeeId, token, signal) {
  const data = await apiRequest(`/api/employees/${employeeId}/family-relations`, {
    token,
    signal,
  })
  if (!Array.isArray(data)) {
    throw new ApiError('Dữ liệu danh sách người thân không hợp lệ.', 200)
  }
  return data.map(fromFamilyRelationDTO)
}

/**
 * Thêm mới quan hệ gia đình: POST /api/employees/{employeeId}/family-relations
 */
export async function createFamilyRelation(employeeId, draft, token, signal) {
  const body = toFamilyRelationRequest(draft)
  const data = await apiRequest(`/api/employees/${employeeId}/family-relations`, {
    method: 'POST',
    token,
    body,
    signal,
  })
  if (!data?.relationId) {
    throw new ApiError('Phản hồi thêm mới không hợp lệ.', 200)
  }
  return fromFamilyRelationDTO(data)
}

/**
 * Cập nhật quan hệ gia đình: PUT /api/family-relations/{id}
 */
export async function updateFamilyRelation(id, draft, token, signal) {
  const body = toFamilyRelationRequest(draft)
  const data = await apiRequest(`/api/family-relations/${id}`, {
    method: 'PUT',
    token,
    body,
    signal,
  })
  if (!data?.relationId) {
    throw new ApiError('Phản hồi cập nhật không hợp lệ.', 200)
  }
  return fromFamilyRelationDTO(data)
}

/**
 * Xóa quan hệ gia đình: DELETE /api/family-relations/{id}
 */
export async function deleteFamilyRelation(id, token, signal) {
  return apiRequest(`/api/family-relations/${id}`, {
    method: 'DELETE',
    token,
    signal,
  })
}

