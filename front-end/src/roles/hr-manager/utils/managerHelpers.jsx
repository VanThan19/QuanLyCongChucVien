// Avatar viết tắt
export const getInitials = (fullName = '') => {
  if (!fullName) return 'CB'
  const parts = fullName.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase()
}

export const LEADER_RATINGS = [
  { value: 'EXCELLENT', label: 'Hoàn thành xuất sắc nhiệm vụ' },
  { value: 'GOOD', label: 'Hoàn thành tốt nhiệm vụ' },
  { value: 'SATISFACTORY', label: 'Hoàn thành nhiệm vụ' },
  { value: 'UNSATISFACTORY', label: 'Không hoàn thành nhiệm vụ' },
]

// Ban Giám hiệu dùng chung màn hình này: xem toàn cơ quan, xếp loại trưởng đơn vị và phê duyệt kết quả
export const TAB_TITLES = {
  OVERVIEW: 'Tổng quan 10 đơn vị',
  EMPLOYEES: 'Danh bạ cán bộ',
  EVALUATIONS: 'Hội đồng Thi đua',
  REQUESTS: 'Thẩm định bổ sung lý lịch',
}
