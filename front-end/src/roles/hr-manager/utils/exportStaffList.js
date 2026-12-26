import { staffCategoryLabel } from '@/shared/data/staffCategory'
import { downloadCsv } from '@/shared/utils/csv'
import { fetchEmployees } from '../api/hrManagerApi'

const PAGE_SIZE = 500

const HEADERS = [
  'STT', 'Mã Cán Bộ', 'Họ và Tên', 'Giới Tính', 'Ngày Sinh', 'Đơn Vị Công Tác', 'Chức Vụ Hiện Tại',
  'Loại Cán Bộ', 'Ngạch', 'Học Vị Cao Nhất', 'Số CCCD', 'Trạng Thái Hồ Sơ',
]

/**
 * Xuất mọi cán bộ khớp bộ lọc, không chỉ trang đang xem. Trả về số người đã xuất, 0 là không có ai khớp.
 * @param match lọc thêm phía trình duyệt cho các bộ lọc nhanh mà API không có
 */
export async function exportStaffList({ filters = {}, match = () => true, fileName, token }) {
  const staff = []
  let totalPages = 1
  for (let page = 0; page < totalPages; page += 1) {
    const result = await fetchEmployees({ ...filters, page, size: PAGE_SIZE }, token)
    staff.push(...result.content)
    totalPages = result.totalPages
  }
  const matched = staff.filter(match)
  if (matched.length === 0) return 0

  downloadCsv(fileName, HEADERS, matched.map((emp, index) => [
    index + 1,
    emp.employeeCode,
    emp.birthName,
    emp.gender,
    emp.dateOfBirth,
    emp.unitName,
    emp.currentPosition,
    staffCategoryLabel(emp.staffCategory),
    emp.civilServiceRank,
    emp.highestQualification,
    emp.identityNumber ? `'${emp.identityNumber}` : '',
    emp.profileStatus === 'APPROVED' ? 'Đã chuẩn hóa' : 'Đang cập nhật',
  ]))
  return matched.length
}
