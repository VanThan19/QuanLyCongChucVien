import { familyGroups } from '@/shared/data/familyRelations'

/**
 * Các mục cán bộ được đề nghị cập nhật.
 * Nhãn phải trùng với ProfileUpdateField và RecordGroup ở back-end thì khi duyệt mới ghi được vào hồ sơ.
 */
export const profileFieldGroups = [
  {
    title: 'Thông tin cá nhân',
    fields: [
      { name: 'Họ và tên khai sinh', maxLength: 200 },
      { name: 'Tên gọi khác', maxLength: 200 },
      { name: 'Ngày sinh', type: 'date' },
      { name: 'Giới tính', type: 'select', options: ['Nam', 'Nữ', 'Khác'] },
      { name: 'Nơi sinh', maxLength: 500 },
      { name: 'Quê quán', maxLength: 500 },
      { name: 'Dân tộc', maxLength: 100 },
      { name: 'Tôn giáo', maxLength: 100 },
      { name: 'Số CCCD', maxLength: 30 },
      { name: 'Ngày cấp CCCD', type: 'date' },
      { name: 'Số sổ BHXH', maxLength: 50 },
      { name: 'Tình trạng sức khỏe', maxLength: 200 },
    ],
  },
  {
    title: 'Địa chỉ',
    fields: [
      { name: 'Hộ khẩu thường trú', maxLength: 500 },
      { name: 'Nơi ở hiện nay', maxLength: 500 },
    ],
  },
  {
    title: 'Trình độ',
    fields: [
      { name: 'Trình độ giáo dục phổ thông', maxLength: 200 },
      { name: 'Trình độ chuyên môn cao nhất', maxLength: 300 },
      { name: 'Lý luận chính trị', maxLength: 200 },
      { name: 'Quản lý nhà nước', maxLength: 200 },
      { name: 'Tin học', maxLength: 300 },
      { name: 'Sở trường công tác', type: 'textarea', maxLength: 1000 },
    ],
  },
  {
    title: 'Đảng và công tác',
    fields: [
      { name: 'Ngày vào Đảng', type: 'date' },
      { name: 'Ngày vào Đảng chính thức', type: 'date' },
      { name: 'Chức vụ hiện tại', maxLength: 200 },
      { name: 'Cơ quan tuyển dụng', maxLength: 300 },
      { name: 'Khen thưởng', type: 'textarea', maxLength: 20000 },
      { name: 'Kỷ luật', type: 'textarea', maxLength: 20000 },
    ],
  },
]

const sideOptions = familyGroups.map((group) => ({
  value: group.id === 'spouse' ? 'SPOUSE' : 'SELF',
  label: group.title,
}))

function relationOptions(data) {
  const groupId = data.side === 'SPOUSE' ? 'spouse' : 'self'
  return familyGroups.find((group) => group.id === groupId)?.relations ?? []
}

/** Các bảng con của hồ sơ: mỗi yêu cầu được duyệt sẽ thêm một dòng mới. */
export const recordGroups = {
  'Quá trình đào tạo': [
    { name: 'certificate', label: 'Văn bằng / chứng chỉ', required: true, maxLength: 255, wide: true },
    { name: 'schoolName', label: 'Trường / cơ sở đào tạo', required: true, maxLength: 255, wide: true },
    { name: 'major', label: 'Chuyên ngành', maxLength: 255 },
    { name: 'trainingType', label: 'Hình thức đào tạo', maxLength: 100 },
    { name: 'fromDate', label: 'Từ ngày', type: 'date' },
    { name: 'toDate', label: 'Đến ngày', type: 'date' },
    { name: 'notes', label: 'Ghi chú (số hiệu, xếp loại)', wide: true },
  ],
  'Ngoại ngữ': [
    { name: 'language', label: 'Ngoại ngữ', required: true, maxLength: 100 },
    { name: 'level', label: 'Trình độ', required: true, maxLength: 50 },
    { name: 'issuer', label: 'Nơi cấp', required: true, maxLength: 255 },
    { name: 'year', label: 'Năm cấp', required: true, type: 'number', min: 1950, max: 2100 },
  ],
  'Quá trình công tác': [
    { name: 'workingUnit', label: 'Đơn vị công tác', required: true, maxLength: 255, wide: true },
    { name: 'positionTitle', label: 'Chức danh / chức vụ', maxLength: 255, wide: true },
    { name: 'fromDate', label: 'Từ ngày', required: true, type: 'date' },
    { name: 'toDate', label: 'Đến ngày', type: 'date' },
    { name: 'jobDescription', label: 'Công việc đảm nhiệm', type: 'textarea', wide: true },
  ],
  'Quan hệ gia đình': [
    { name: 'side', label: 'Nhóm', required: true, type: 'select', options: sideOptions },
    { name: 'relationship', label: 'Mối quan hệ', required: true, type: 'select', options: relationOptions },
    { name: 'fullName', label: 'Họ và tên', required: true, maxLength: 200 },
    { name: 'yearOfBirth', label: 'Năm sinh', type: 'number', min: 1800, max: 2200 },
    { name: 'occupation', label: 'Nghề nghiệp', maxLength: 300 },
    { name: 'workplace', label: 'Nơi làm việc', maxLength: 300 },
    { name: 'address', label: 'Địa chỉ', maxLength: 500, wide: true },
  ],
  'Lịch sử chức vụ': [
    { name: 'positionTitle', label: 'Chức vụ', required: true, maxLength: 255 },
    { name: 'unitName', label: 'Đơn vị', maxLength: 255 },
    { name: 'fromDate', label: 'Từ ngày', required: true, type: 'date' },
    { name: 'toDate', label: 'Đến ngày', type: 'date' },
    { name: 'decisionNumber', label: 'Số quyết định', maxLength: 100 },
    { name: 'decisionDate', label: 'Ngày quyết định', type: 'date' },
  ],
}

export function findProfileField(name) {
  return profileFieldGroups.flatMap((group) => group.fields).find((field) => field.name === name) ?? null
}

/** Lỗi theo từng ô của một dòng bảng con, rỗng nếu hợp lệ. */
export function validateRecord(groupName, data) {
  const errors = {}
  for (const field of recordGroups[groupName] ?? []) {
    const value = String(data[field.name] ?? '').trim()
    if (field.required && !value) {
      errors[field.name] = `Vui lòng ${field.type === 'select' ? 'chọn' : 'nhập'} ${field.label.toLowerCase()}.`
    } else if (value && field.type === 'number') {
      const number = Number(value)
      if (!Number.isInteger(number) || number < field.min || number > field.max) {
        errors[field.name] = `${field.label} phải từ ${field.min} đến ${field.max}.`
      }
    }
  }
  if (data.fromDate && data.toDate && data.toDate < data.fromDate) {
    errors.toDate = 'Đến ngày không được trước từ ngày.'
  }
  return errors
}
