import { CheckCircle2, Clock3, FilePlus2 } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function ProfileLockBanner({ isPending, isApproved }) {
  if (isPending) {
    return (
      <div className="mb-4 flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50/90 p-4 text-sm text-amber-900">
        <div className="flex items-center gap-2.5">
          <Clock3 className="h-5 w-5 shrink-0 text-amber-600" />
          <span>
            Hồ sơ đang trong quá trình thẩm tra bởi Phòng Nhân sự. Hệ thống <strong>tạm khóa chỉnh sửa trực tiếp</strong> cho đến khi có kết quả xét duyệt.
          </span>
        </div>
      </div>
    )
  }

  if (isApproved) {
    return (
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50/90 p-4 text-sm text-emerald-900">
        <div className="flex items-center gap-2.5">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          <span>
            Hồ sơ lý lịch đã được <strong>phê duyệt chính thức</strong>. Để đề nghị điều chỉnh hoặc bổ sung thông tin, vui lòng gửi qua mục Bổ sung lý lịch.
          </span>
        </div>
        <Link
          to="/employee/ho-so-ca-nhan/bo-sung-ly-lich"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800"
        >
          <FilePlus2 className="h-4 w-4" />
          Gửi yêu cầu bổ sung
        </Link>
      </div>
    )
  }

  return null
}
