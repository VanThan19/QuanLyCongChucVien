import { personalProfileSections } from '../data/personalProfileForm'

const DATE_FIELDS = new Set([
  'dateOfBirth',
  'recruitmentDate',
  'appointmentDate',
  'rankAppointmentDate',
  'partyJoinDate',
  'partyOfficialDate',
  'enlistmentDate',
  'dischargeDate',
  'identityIssueDate',
])

const DECIMAL_FIELDS = new Set(['height', 'weight'])

/** Trường có trên form nhưng không thuộc hồ sơ EmployeeProfiles. */
export const LOCAL_ONLY_FIELDS = [
  'salaryGrade',
  'salaryCoefficient',
  'salaryEffectiveDate',
  'positionAllowance',
  'otherAllowance',
]

const FORM_TO_API = {
  fullName: 'birthName',
  otherName: 'otherName',
  dateOfBirth: 'dateOfBirth',
  gender: 'gender',
  birthPlace: 'birthPlace',
  hometown: 'hometown',
  ethnicity: 'ethnicity',
  religion: 'religion',
  permanentAddress: 'permanentAddress',
  currentAddress: 'currentAddress',
  recruitmentJob: 'recruitmentOccupation',
  recruitmentDate: 'recruitmentDate',
  recruitmentAgency: 'recruitmentAgency',
  currentPosition: 'currentPosition',
  appointmentDate: 'appointmentDate',
  mainDuty: 'mainDuty',
  civilServiceRank: 'civilServiceRank',
  rankAppointmentDate: 'rankAppointmentDate',
  rankCode: 'rankCode',
  generalEducation: 'educationLevel',
  highestQualification: 'highestQualification',
  politicalTheory: 'politicalTheory',
  stateManagement: 'stateManagementLevel',
  foreignLanguage: 'foreignLanguage',
  informationTechnology: 'computerSkill',
  partyJoinDate: 'partyJoinDate',
  partyOfficialDate: 'officialPartyDate',
  socialOrgJoinDate: 'socialOrganizationHistory',
  enlistmentDate: 'militaryEnlistmentDate',
  dischargeDate: 'militaryDischargeDate',
  highestMilitaryRank: 'highestMilitaryRank',
  honoraryTitles: 'highestHonorTitle',
  strengths: 'workStrengths',
  rewards: 'rewards',
  discipline: 'discipline',
  healthStatus: 'healthStatus',
  height: 'heightCm',
  weight: 'weightKg',
  bloodType: 'bloodType',
  warInvalid: 'warInvalidCategory',
  policyFamily: 'policyFamilyStatus',
  identityNumber: 'identityNumber',
  identityIssueDate: 'identityIssueDate',
  socialInsuranceNumber: 'socialInsuranceNumber',
  portrait: 'portraitPhoto',
}

const API_TO_FORM = Object.fromEntries(
  Object.entries(FORM_TO_API).map(([formName, apiName]) => [apiName, formName]),
)

export function createEmptyProfile() {
  const profile = { portrait: '' }
  for (const section of personalProfileSections) {
    for (const field of section.fields) {
      profile[field.name] = ''
    }
  }
  return profile
}

export function toFormProfile(dto) {
  const profile = createEmptyProfile()
  if (!dto) return profile

  for (const [formName, apiName] of Object.entries(FORM_TO_API)) {
    profile[formName] = readApiValue(formName, dto[apiName])
  }
  return profile
}

const PORTRAIT_LIMIT = 500

/** Ảnh chọn từ máy là data URL, chỉ để xem trước. API chỉ nhận đường dẫn tối đa 500 ký tự. */
export function isLocalPortraitPreview(value) {
  if (value == null) return false
  const text = String(value).trim()
  if (!text) return false
  return text.startsWith('data:') || text.length > PORTRAIT_LIMIT
}

export function keepLocalFields(profile, previous) {
  const next = { ...profile }
  for (const name of LOCAL_ONLY_FIELDS) {
    next[name] = previous?.[name] ?? ''
  }
  if (isLocalPortraitPreview(previous?.portrait)) {
    next.portrait = previous.portrait
  }
  return next
}

/** PUT thay toàn bộ hồ sơ. Giữ các trường không có trên form để không bị ghi thành null. */
export function toEmployeeRequest(form, source) {
  const request = {
    unitId: source?.unitId ?? null,
    employeeCode: blankToNull(source?.employeeCode),
    personalHistory: source?.personalHistory ?? null,
    foreignRelationsHistory: source?.foreignRelationsHistory ?? null,
    foreignRelativesHistory: source?.foreignRelativesHistory ?? null,
    agencyAssessment: source?.agencyAssessment ?? null,
    profileStatus: source?.profileStatus ?? null,
  }

  for (const [formName, apiName] of Object.entries(FORM_TO_API)) {
    request[apiName] = writeApiValue(formName, form?.[formName])
  }
  if (isLocalPortraitPreview(form?.portrait)) {
    const stored = source?.portraitPhoto
    request.portraitPhoto = isLocalPortraitPreview(stored) ? null : blankToNull(stored)
  }
  return request
}

export function mapApiFieldErrors(fieldErrors) {
  const formErrors = {}
  const rest = []
  for (const [apiName, message] of Object.entries(fieldErrors ?? {})) {
    const formName = API_TO_FORM[apiName]
    if (formName) formErrors[formName] = message
    else if (message) rest.push(message)
  }
  return { formErrors, rest }
}

function readApiValue(formName, value) {
  if (value == null) return ''
  if (DATE_FIELDS.has(formName)) return dateText(value)
  if (DECIMAL_FIELDS.has(formName)) return numberText(value)
  return String(value)
}

function writeApiValue(formName, value) {
  if (DECIMAL_FIELDS.has(formName)) return decimalOrNull(value)
  return blankToNull(value)
}

function blankToNull(value) {
  if (value == null) return null
  const text = String(value).trim()
  return text === '' ? null : text
}

function decimalOrNull(value) {
  const text = blankToNull(value)
  if (text == null) return null
  const number = Number(text)
  return Number.isFinite(number) ? number : null
}

function dateText(value) {
  if (Array.isArray(value) && value.length >= 3) {
    const [year, month, day] = value
    if (!year || !month || !day) return ''
    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  }
  const match = String(value).match(/^(\d{4}-\d{2}-\d{2})/)
  return match ? match[1] : ''
}

function numberText(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return String(value)
  return String(number)
}
