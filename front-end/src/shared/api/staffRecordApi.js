import { apiRequest } from '@/shared/api/http'
import { ApiError } from '@/shared/auth/authApi'
import { toFormProfile } from '@/shared/api/personalProfileMap'
import { normalizeStaffRecordExtras } from '@/shared/api/staffRecordExtras'

/**
 * Chuẩn hóa dữ liệu trả về từ GET /api/employees/{employeeId}/staff-record
 */
function normalizeStaffRecord(data) {
  if (!data) return null
  const rawProfile = data.profile || {}
  const profile = {
    ...rawProfile,
    ...toFormProfile(rawProfile),
  }
  if (!profile.fullName && rawProfile.fullName) profile.fullName = rawProfile.fullName
  if (!profile.fullName && rawProfile.birthName) profile.fullName = rawProfile.birthName
  if (!profile.employeeCode && rawProfile.employeeCode) profile.employeeCode = rawProfile.employeeCode
  if (!profile.workingUnit) profile.workingUnit = rawProfile.unitName || ''

  const trainings = Array.isArray(data.trainings)
    ? data.trainings.map((item) => ({
        id: item.trainingId || item.id || '',
        schoolName: item.schoolName || '',
        major: item.major || '',
        startMonth: item.startMonth || (item.fromDate ? item.fromDate.slice(0, 7) : ''),
        endMonth: item.endMonth || (item.toDate ? item.toDate.slice(0, 7) : ''),
        trainingForm: item.trainingType || item.trainingForm || '',
        credential: item.certificate || item.credential || '',
        notes: item.notes || '',
      }))
    : []

  const workHistories = Array.isArray(data.workHistories)
    ? data.workHistories.map((item) => ({
        id: item.workId || item.id || '',
        startMonth: item.startMonth || (item.fromDate ? item.fromDate.slice(0, 7) : ''),
        endMonth: item.endMonth || (item.toDate ? item.toDate.slice(0, 7) : ''),
        position: item.positionTitle || item.position || '',
        organization: item.workingUnit || item.organization || '',
        jobDescription: item.jobDescription || '',
        notes: item.notes || '',
      }))
    : []

  const positionHistories = Array.isArray(data.positionHistories)
    ? data.positionHistories.map((item) => ({
        id: item.positionHistoryId || item.id || '',
        position: item.positionTitle || item.position || '',
        organization: item.unitName || item.organization || '',
        fromDate: item.fromDate || '',
        toDate: item.toDate || '',
        decisionNumber: item.decisionNumber || '',
        decisionDate: item.decisionDate || '',
        notes: item.notes || '',
      }))
    : []

  const foreignLanguages = Array.isArray(data.foreignLanguages)
    ? data.foreignLanguages.map((item) => ({
        id: item.languageId || item.id || '',
        language: item.language || '',
        level: item.level || '',
        issuer: item.issuer || '',
        year: String(item.year || ''),
      }))
    : []

  const familyRelations = Array.isArray(data.familyRelations)
    ? data.familyRelations.map((item) => {
        const side = String(item.side || '').toUpperCase()
        return {
          id: item.relationId || item.id || '',
          groupId: side === 'SPOUSE' || item.groupId === 'spouse' ? 'spouse' : 'self',
          relation: item.relationship || item.relation || '',
          fullName: item.fullName || '',
          birthYear: item.yearOfBirth ? String(item.yearOfBirth) : (item.birthYear ? String(item.birthYear) : ''),
          details: item.details || [item.occupation, item.workplace, item.address].filter(Boolean).join(' - ') || '',
        }
      })
    : []

  return {
    profile,
    trainings,
    workHistories,
    positionHistories,
    foreignLanguages,
    familyRelations,
    attachments: data.attachments || [],
    ...normalizeStaffRecordExtras(data),
  }
}

/**
 * Lấy toàn bộ sơ yếu lý lịch viên chức: GET /api/employees/{employeeId}/staff-record
 */
export async function getStaffRecord(employeeId, token, signal) {
  const data = await apiRequest(`/api/employees/${employeeId}/staff-record`, {
    token,
    signal,
  })
  if (!data || typeof data !== 'object') {
    throw new ApiError('Dữ liệu sơ yếu lý lịch không hợp lệ.', 200)
  }
  const record = normalizeStaffRecord(data)
  // Hồ sơ chỉ trả mã đơn vị, tra thêm tên để in đúng trên lý lịch
  if (!record.profile.unitName && record.profile.unitId) {
    const units = await apiRequest('/api/units', { token, signal }).catch(() => [])
    record.profile.unitName = units?.find((unit) => unit.unitId === record.profile.unitId)?.unitName || ''
  }
  return record
}
