/** Cán bộ là công chức hay viên chức, khớp enum StaffCategory của backend. */
export const STAFF_CATEGORIES = [
  { value: 'CONG_CHUC', label: 'Công chức' },
  { value: 'VIEN_CHUC', label: 'Viên chức' },
]

export function staffCategoryLabel(value) {
  return STAFF_CATEGORIES.find((item) => item.value === value)?.label || 'Chưa phân loại'
}
