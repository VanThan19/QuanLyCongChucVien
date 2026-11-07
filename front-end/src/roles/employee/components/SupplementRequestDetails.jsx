import { useEffect } from 'react'
import { AlertCircle, Ban, Check, CheckCircle2, Clock3, Loader2, UserCheck, X } from 'lucide-react'

const statusStyles = {
  'Chờ duyệt': 'border-amber-200 bg-amber-50 text-amber-700',
  'Đã duyệt': 'border-emerald-200 bg-emerald-50 text-emerald-700',
  'Từ chối': 'border-rose-200 bg-rose-50 text-rose-700',
  'Đã hủy': 'border-slate-200 bg-slate-100 text-slate-600',
}

function formatDate(value) {
  if (!value) return '—'
  const [year, month, day] = value.split('-')
  if (!year || !month || !day) return value
  return `${day}/${month}/${year}`
}

function StatusBadge({ status }) {
  let Icon = Clock3
  if (status === 'Đã duyệt') Icon = Check
  else if (status === 'Từ chối') Icon = X
  else if (status === 'Đã hủy') Icon = Ban

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${
        statusStyles[status] || statusStyles['Đã hủy']
      }`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {status}
    </span>
  )
}

export default function SupplementRequestDetails({
  request,
  onClose,
  onCancelRequest,
  cancelling = false,
}) {
  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'Escape' && !cancelling) onClose()
    }
    if (request) {
      document.addEventListener('keydown', onKeyDown)
      return () => document.removeEventListener('keydown', onKeyDown)
    }
  }, [request, onClose, cancelling])

  if (!request) return null

  const isPending = request.status === 'Chờ duyệt' || request.rawStatus === 'PENDING'
  const isRejected = request.status === 'Từ chối' || request.rawStatus === 'REJECTED'
  const isApproved = request.status === 'Đã duyệt' || request.rawStatus === 'APPROVED'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-xs"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !cancelling) onClose()
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="request-detail-title"
        className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
      >
        {/* Header Modal */}
        <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand">
              Chi tiết yêu cầu bổ sung
            </p>
            <h2 id="request-detail-title" className="mt-1 text-lg font-bold text-slate-900">
              {request.field}
            </h2>
          </div>
          <button
            type="button"
            disabled={cancelling}
            onClick={onClose}
            aria-label="Đóng chi tiết"
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        {/* Nội dung chi tiết */}
        <div className="space-y-4 px-5 py-5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50/70 p-3">
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">Trạng thái:</span>
              <StatusBadge status={request.status} />
            </div>
            <div className="text-xs text-slate-500">
              <span>Ngày gửi: </span>
              <span className="font-semibold text-slate-700">{formatDate(request.submittedAt)}</span>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase">
              Thông tin hiện tại trong hồ sơ
            </label>
            <div className="mt-1.5 whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
              {request.currentValue || 'Chưa có thông tin trong hồ sơ.'}
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-brand uppercase">
              Nội dung đề nghị cập nhật / bổ sung mới
            </label>
            <div className="mt-1.5 whitespace-pre-wrap rounded-lg border border-blue-200 bg-blue-50/50 p-3 text-sm font-medium text-slate-900">
              {request.requestedValue || '—'}
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase">
              Lý do đề nghị bổ sung
            </label>
            <div className="mt-1.5 whitespace-pre-wrap rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-700">
              {request.reason || '—'}
            </div>
          </div>

          {/* Phản hồi từ nhân sự khi bị TỪ CHỐI */}
          {isRejected ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50/80 p-4">
              <div className="flex items-center gap-2 text-rose-800">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                <h4 className="text-sm font-semibold">Lý do từ chối từ bộ phận nhân sự</h4>
              </div>
              <p className="mt-2 text-sm text-rose-900">
                {request.reviewerNote || 'Yêu cầu không được phê duyệt. Vui lòng liên hệ bộ phận nhân sự để biết thêm chi tiết.'}
              </p>
              {request.reviewedByName ? (
                <div className="mt-3 flex items-center gap-1.5 text-xs text-rose-700/80">
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>Người duyệt: {request.reviewedByName}</span>
                  {request.reviewedAt ? <span>• {formatDate(request.reviewedAt)}</span> : null}
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Phản hồi từ nhân sự khi ĐÃ DUYỆT */}
          {isApproved ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-4">
              <div className="flex items-center gap-2 text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <h4 className="text-sm font-semibold">Đã được phê duyệt và cập nhật hồ sơ</h4>
              </div>
              {request.reviewerNote ? (
                <p className="mt-2 text-sm text-emerald-900">
                  {request.reviewerNote}
                </p>
              ) : (
                <p className="mt-2 text-xs text-emerald-700">
                  Thông tin đã được cán bộ quản lý nhân sự đối chiếu và đồng bộ vào sơ yếu lý lịch Mẫu 2C.
                </p>
              )}
              {request.reviewedByName ? (
                <div className="mt-3 flex items-center gap-1.5 text-xs text-emerald-700/80">
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>Người duyệt: {request.reviewedByName}</span>
                  {request.reviewedAt ? <span>• {formatDate(request.reviewedAt)}</span> : null}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* Footer Actions */}
        <footer className="flex items-center justify-between border-t border-slate-100 px-5 py-4 sm:px-6">
          <div>
            {isPending ? (
              <button
                type="button"
                disabled={cancelling}
                onClick={() => onCancelRequest(request.id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3.5 py-2 text-sm font-semibold text-rose-600 shadow-xs transition hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
              >
                {cancelling ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Đang hủy yêu cầu...
                  </>
                ) : (
                  <>
                    <Ban className="h-4 w-4" aria-hidden="true" />
                    Hủy yêu cầu này
                  </>
                )}
              </button>
            ) : null}
          </div>
          <button
            type="button"
            disabled={cancelling}
            onClick={onClose}
            className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-800 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-50"
          >
            Đóng
          </button>
        </footer>
      </section>
    </div>
  )
}
