import { AlertCircle, CheckCircle2, Clock3, FilePlus2, LockOpen } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatDateTime } from '@/shared/utils/date'

export default function ProfileLockBanner({
  isPending,
  isApproved,
  isEditWindowActive,
  editWindowUntil,
  isRejected,
  rejectReason,
}) {
  if (isRejected) {
    return (
      <div className="mb-3 flex items-start gap-2.5 border border-rose-300 border-l-4 border-l-rose-700 bg-rose-50 px-3.5 py-2 text-xs text-rose-900">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" />
        <span className="whitespace-pre-wrap">
          <strong>Hồ sơ bị trả lại.</strong> Lý do: {rejectReason || 'Phòng TCCB chưa ghi lý do.'} Sửa xong, vào Thông tin
          chung và bấm Nộp hồ sơ.
        </span>
      </div>
    )
  }

  if (isEditWindowActive && (isPending || isApproved)) {
    return (
      <div className="mb-3 flex items-center gap-2.5 border border-blue-300 border-l-4 border-l-blue-700 bg-blue-50/60 px-3.5 py-2 text-xs text-blue-900">
        <LockOpen className="h-4 w-4 shrink-0 text-blue-700" />
        <span>
          Trưởng đơn vị hoặc Phòng TCCB đã <strong>mở cổng chỉnh sửa hồ sơ</strong>
          {editWindowUntil ? ` đến ${formatDateTime(editWindowUntil)}` : ''}.{' '}
          {isPending
            ? 'Hồ sơ đang chờ duyệt lại, bạn vẫn sửa tiếp được trong thời gian này.'
            : 'Sau khi bạn thay đổi, hồ sơ sẽ chuyển về chờ duyệt lại.'}
        </span>
      </div>
    )
  }

  if (isPending) {
    return (
      <div className="mb-3 flex items-center gap-2.5 border border-amber-300 border-l-4 border-l-amber-600 bg-amber-50/70 px-3.5 py-2 text-xs text-amber-900">
        <Clock3 className="h-4 w-4 shrink-0 text-amber-700" />
        <span>
          Hồ sơ đang trong quá trình thẩm tra bởi Phòng Nhân sự. Hệ thống <strong>tạm khóa chỉnh sửa trực tiếp</strong>.
        </span>
      </div>
    )
  }

  if (isApproved) {
    return (
      <div className="mb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border border-gray-300 border-l-4 border-l-gray-800 bg-white px-3.5 py-2 text-xs text-gray-800">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-gray-700" />
          <span>
            Hồ sơ lý lịch đã được <strong>phê duyệt chính thức</strong>. Để đề nghị điều chỉnh hoặc bổ sung, vui lòng gửi yêu cầu.
          </span>
        </div>
        <Link
          to="/employee/ho-so-ca-nhan/bo-sung-ly-lich"
          className="inline-flex shrink-0 items-center gap-1 rounded-md bg-blue-700 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-blue-800"
        >
          <FilePlus2 className="h-3.5 w-3.5" />
          Bổ sung lý lịch
        </Link>
      </div>
    )
  }

  return null
}
