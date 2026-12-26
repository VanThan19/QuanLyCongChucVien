// Một tên và một màu cho mỗi trạng thái hồ sơ, mọi quyền đều thấy như nhau
export const PROFILE_STATUS = {
  DRAFT: { label: 'Bản nháp', cls: 'bg-gray-100 text-gray-700 border-gray-300' },
  PENDING: { label: 'Chờ thẩm tra', cls: 'bg-amber-50 text-amber-800 border-amber-300' },
  APPROVED: { label: 'Đã chuẩn hóa', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  REJECTED: { label: 'Yêu cầu sửa', cls: 'bg-rose-50 text-rose-700 border-rose-300' },
}

export const profileStatus = (code) => PROFILE_STATUS[code] || PROFILE_STATUS.DRAFT
