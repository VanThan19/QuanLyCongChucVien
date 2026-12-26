export const getInitials = (fullName = '') => {
  if (!fullName) return 'CB'
  const parts = fullName.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase()
}

/** Lọc nhanh phía trình duyệt, API chưa có các bộ lọc này. */
export const matchesQuickFilter = (emp, filter) => {
  const position = (emp.currentPosition || '').toLowerCase()
  switch (filter) {
    case 'CONG_CHUC':
    case 'VIEN_CHUC':
      return emp.staffCategory === filter
    case 'CHUA_PHAN_LOAI':
      return !emp.staffCategory
    case 'GIANG_VIEN':
      return position.includes('giảng viên')
    case 'CHUYEN_VIEN':
      return position.includes('chuyên viên')
    case 'NU':
      return emp.gender === 'Nữ'
    case 'NAM':
      return emp.gender === 'Nam'
    case 'DANG_VIEN':
      return Boolean(emp.partyJoinDate)
    default:
      return true
  }
}

export const PAY_RISE_TYPE_NOTES = {
  REGULAR: 'Nâng bậc lương định kỳ thường xuyên theo NĐ 204/2004/NĐ-CP',
  EARLY_MERIT: 'Nâng bậc lương trước thời hạn do lập thành tích xuất sắc trong thực hiện nhiệm vụ',
  EARLY_RETIREMENT: 'Nâng bậc lương trước thời hạn khi có thông báo nghỉ hưu',
  SENIORITY_OVER_GRADE: 'Xét hưởng phụ cấp thâm niên vượt khung do đã giữ bậc cuối cùng của ngạch',
  SYNC_CURRENT: 'Cập nhật mốc lương hiện hưởng theo quyết định gần nhất',
}

export const PAY_RISE_WARNING_CLASS = {
  DUE_NOW: 'bg-rose-100 text-rose-800 border-rose-300 font-bold',
  UPCOMING_30: 'bg-amber-100 text-amber-800 border-amber-300 font-semibold',
  UPCOMING_90: 'bg-blue-100 text-blue-800 border-blue-200',
  NORMAL: 'bg-slate-100 text-slate-700 border-slate-200',
}

export const OWN_RECORD_NOTE = 'Hồ sơ của chính bạn, do người khác của Phòng TCCB xử lý'


export const TAB_TITLES = {
  DIRECTORY: 'Danh bạ cán bộ',
  VERIFICATION: 'Rà soát và thẩm định lý lịch',
  SALARY: 'Nâng bậc lương',
  CONTRACTS: 'Hợp đồng lao động',
  DISCIPLINE_REWARDS: 'Khen thưởng - Kỷ luật',
  AUDIT_LOGS: 'Nhật ký lưu vết',
}

const EDITABLE_PROFILE_FIELDS = [
  'unitId', 'employeeCode', 'birthName', 'otherName', 'dateOfBirth', 'gender',
  'birthPlace', 'hometown', 'ethnicity', 'religion', 'permanentAddress', 'currentAddress',
  'recruitmentOccupation', 'recruitmentDate', 'recruitmentAgency',
  'currentPosition', 'appointmentDate', 'mainDuty',
  'staffCategory', 'civilServiceRank', 'rankAppointmentDate', 'rankCode',
  'educationLevel', 'highestQualification', 'politicalTheory', 'stateManagementLevel',
  'foreignLanguage', 'computerSkill', 'partyJoinDate', 'officialPartyDate',
  'socialOrganizationHistory', 'militaryEnlistmentDate', 'militaryDischargeDate',
  'highestMilitaryRank', 'highestHonorTitle', 'workStrengths',
  'rewards', 'discipline', 'healthStatus', 'heightCm', 'weightKg',
  'bloodType', 'warInvalidCategory', 'policyFamilyStatus',
  'identityNumber', 'identityIssueDate', 'socialInsuranceNumber', 'portraitPhoto',
  'personalHistory', 'foreignRelationsHistory', 'foreignRelativesHistory',
  'agencyAssessment',
]

// Trạng thái không nằm trong form: chỉ đổi khi nộp, duyệt hoặc trả lại
export const EMPTY_STAFF_FORM = {
  unitId: '',
  employeeCode: '',
  birthName: '',
  gender: '',
  dateOfBirth: '',
  birthPlace: '',
  hometown: '',
  permanentAddress: '',
  identityNumber: '',
  currentPosition: '',
  staffCategory: '',
  civilServiceRank: '',
  rankCode: '',
  highestQualification: '',
  mainDuty: '',
  recruitmentDate: '',
  partyJoinDate: '',
  agencyAssessment: '',
}

/** Mã gợi ý khi hồ sơ chưa có mã ngạch. Công chức có nhiều ngạch nên để Phòng TCCB tự nhập. */
export const fallbackRankCode = (staffCategory) => (staffCategory === 'CONG_CHUC' ? '' : 'V.07.01.03')

export const QUALIFICATIONS = ['Tiến sĩ', 'Thạc sĩ', 'Đại học', 'Cao đẳng', 'Trung cấp']

export const buildEmployeePayload = (form, baseEmployee = null) => {
  // Máy chủ dựa vào contentVersion để không ghi đè nội dung người khác vừa sửa
  const payload = { contentVersion: baseEmployee?.contentVersion ?? null }
  if (baseEmployee) {
    for (const key of EDITABLE_PROFILE_FIELDS) {
      if (baseEmployee[key] !== undefined && baseEmployee[key] !== '') {
        payload[key] = baseEmployee[key]
      }
    }
  }
  return {
    ...payload,
    unitId: form.unitId ? Number(form.unitId) : null,
    employeeCode: form.employeeCode.trim(),
    birthName: form.birthName.trim(),
    gender: form.gender || null,
    dateOfBirth: form.dateOfBirth || null,
    birthPlace: form.birthPlace.trim() || null,
    hometown: form.hometown.trim() || null,
    permanentAddress: form.permanentAddress.trim() || null,
    identityNumber: form.identityNumber.trim() || null,
    currentPosition: form.currentPosition.trim() || null,
    staffCategory: form.staffCategory || null,
    civilServiceRank: form.civilServiceRank.trim() || null,
    rankCode: form.rankCode.trim() || null,
    highestQualification: form.highestQualification || null,
    mainDuty: form.mainDuty.trim() || null,
    recruitmentDate: form.recruitmentDate || null,
    partyJoinDate: form.partyJoinDate || null,
    agencyAssessment: form.agencyAssessment.trim() || null,
  }
}
