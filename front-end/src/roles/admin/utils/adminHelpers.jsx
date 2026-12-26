export const getInitials = (fullName = '') => {
  if (!fullName) return 'AD'
  const parts = fullName.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase()
}

export const ROLE_LABELS = {
  ADMIN: 'Quản trị hệ thống',
  HR_MANAGER: 'Trưởng phòng TCCB',
  BOARD: 'Ban Giám hiệu',
  UNIT_MANAGER: 'Trưởng đơn vị',
  HR_OFFICER: 'Chuyên viên nhân sự',
  EMPLOYEE: 'Cán bộ, công chức, viên chức',
}
