import { X, Check, FileCheck } from 'lucide-react'
import { formatDateTime } from '@/shared/utils/date'

export default function RequestDetailModal({
  detailRequest,
  setRequestDetailModalOpen,
  parseAllChanges,
  handleOpenReviewModal,
  isRequestTccbExclusive,
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45">
      <div className="relative w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden rounded-md bg-white shadow-2xl border border-slate-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/90 px-6 py-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-blue-600 text-white shadow-xs">
              <FileCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  Chi Tiết Đề Nghị Bổ Sung Lý Lịch #{detailRequest.requestId}
                </h3>
                {detailRequest.requestStatus === 'PENDING' ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800 border border-amber-200">
                    Chờ duyệt
                  </span>
                ) : detailRequest.requestStatus === 'APPROVED' ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800 border border-emerald-200">
                    Đã duyệt
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-800 border border-rose-200">
                    Từ chối
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Cán bộ đề nghị: <strong className="text-slate-700">{detailRequest.requesterName || `CB${String(detailRequest.employeeId || '').padStart(3, '0')}`}</strong>
                {detailRequest.createdAt && ` • Gửi lúc ${formatDateTime(detailRequest.createdAt)}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setRequestDetailModalOpen(false)}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-600 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-sm">
          {/* Tiêu đề & Giải trình đầy đủ */}
          <div className="rounded-md border border-slate-200/80 bg-slate-50/70 p-4 space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Nội dung đề xuất
            </div>
            <h4 className="font-bold text-slate-900 text-sm sm:text-base">
              {detailRequest.requestTitle || 'Đề nghị bổ sung thông tin lý lịch'}
            </h4>
            <div className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-wrap bg-white p-3 rounded-md border border-slate-200/70">
              {detailRequest.requestDescription || 'Không có mô tả giải trình bổ sung.'}
            </div>
          </div>

          {/* Đối chiếu thay đổi đầy đủ (Full Visual Diff) */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Bảng đối chiếu dữ liệu chi tiết (Hiện tại → Đề xuất mới)
            </div>

            {parseAllChanges(detailRequest.requestedChanges).length === 0 ? (
              <div className="rounded-md border border-slate-200 p-4 text-xs text-slate-500 text-center">
                Không có dữ liệu đối chiếu trường cụ thể.
              </div>
            ) : (
              <div className="space-y-2.5">
                {parseAllChanges(detailRequest.requestedChanges).map((diff, i) => (
                  <div key={i} className="rounded-md border border-slate-200 overflow-hidden bg-white">
                    <div className="bg-blue-50/70 px-3.5 py-2 border-b border-blue-100 text-xs font-bold text-blue-800 uppercase tracking-wide">
                      Mục thay đổi: {diff.field}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
                      <div className="p-3.5 bg-slate-50/50">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1">
                          Giá trị hiện tại trong hồ sơ
                        </span>
                        <p className="text-xs sm:text-sm text-slate-600 line-through break-words whitespace-pre-wrap">
                          {diff.currentValue}
                        </p>
                      </div>
                      <div className="p-3.5 bg-emerald-50/30">
                        <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 block mb-1">
                          Thông tin đề xuất cập nhật mới
                        </span>
                        <p className="text-xs sm:text-sm font-semibold text-emerald-800 break-words whitespace-pre-wrap">
                          {diff.requestedValue}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Kết quả thẩm định (nếu đã duyệt / từ chối) */}
          {detailRequest.requestStatus !== 'PENDING' && (
            <div className={`rounded-md border p-4 space-y-1.5 text-xs ${
              detailRequest.requestStatus === 'APPROVED'
                ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                : 'bg-rose-50/70 border-rose-200 text-rose-900'
            }`}>
              <div className="font-bold uppercase tracking-wider text-xs">
                Thông tin xử lý / Thẩm định
              </div>
              <p>
                Người xử lý: <strong>{detailRequest.reviewerName || 'Trưởng đơn vị'}</strong>
                {detailRequest.reviewedAt && ` • Ngày ${formatDateTime(detailRequest.reviewedAt)}`}
              </p>
              {detailRequest.reviewComment && (
                <p className="italic pt-1">Ý kiến: "{detailRequest.reviewComment}"</p>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-6 py-4 shrink-0">
          <button
            type="button"
            onClick={() => setRequestDetailModalOpen(false)}
            className="rounded-md border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
          >
            Đóng lại
          </button>

          {detailRequest.requestStatus === 'PENDING' && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleOpenReviewModal(detailRequest, 'REJECTED')}
                className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-white px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition"
              >
                <X className="h-4 w-4" />
                <span>Từ chối</span>
              </button>
              {isRequestTccbExclusive(detailRequest) ? (
                <span
                  title="Thay đổi Lương, Chức vụ, CCCD, Khen thưởng/Kỷ luật hoặc Tuyển dụng thuộc thẩm quyền phê duyệt của Phòng TCCB"
                  className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800"
                >
                  Thuộc thẩm quyền duyệt của TCCB
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => handleOpenReviewModal(detailRequest, 'APPROVED')}
                  className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 transition"
                >
                  <Check className="h-4 w-4 stroke-[3]" />
                  <span>Phê duyệt cập nhật</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
