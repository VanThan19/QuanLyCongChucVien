import { staffCategoryLabel } from '@/shared/data/staffCategory'
import { downloadCsv } from '@/shared/utils/csv'
import { fetchEmployees } from '@/shared/api/hrManagerApi'
import { profileStatus } from '@/shared/data/profileStatus'

const PAGE_SIZE = 500

const HEADERS = [
  'STT', 'Mã cán bộ', 'Họ và tên', 'Giới tính', 'Ngày sinh', 'Đơn vị công tác', 'Chức vụ hiện tại',
  'Loại cán bộ', 'Ngạch', 'Học vị cao nhất', 'Số CCCD', 'Trạng thái hồ sơ',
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
    profileStatus(emp.profileStatus).label,
  ]))
  return matched.length
}
