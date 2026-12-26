import {
  X,
  CheckCircle2,
  RefreshCw,
  Check,
} from 'lucide-react'

export default function ReviewRequestModal({
  reviewAction,
  selectedRequest,
  setReviewModalOpen,
  handleSubmitReview,
  reviewComment,
  setReviewComment,
  submittingReview,
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
      <div className="relative w-full max-w-lg overflow-hidden rounded-md bg-white shadow-xl border border-slate-200">
        {/* Header */}
        <div className={`flex items-center justify-between border-b px-6 py-4 ${
          reviewAction === 'APPROVED' ? 'bg-emerald-50/80 border-emerald-100' : 'bg-rose-50/80 border-rose-100'
        }`}>
          <div className="flex items-center gap-2.5">
            <div className={`flex h-9 w-9 items-center justify-center rounded-md text-white font-bold ${
              reviewAction === 'APPROVED' ? 'bg-emerald-600' : 'bg-rose-600'
            }`}>
              {reviewAction === 'APPROVED' ? <Check className="h-5 w-5 stroke-[3]" /> : <X className="h-5 w-5 stroke-[3]" />}
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {reviewAction === 'APPROVED' ? 'Phê duyệt đề nghị cập nhật hồ sơ' : 'Từ chối đề nghị cập nhật'}
              </h3>
              <p className="text-xs text-slate-500">Mã yêu cầu: #{selectedRequest.requestId}</p>
            </div>
          </div>
          <button
            onClick={() => setReviewModalOpen(false)}
            className="rounded-md p-1.5 text-slate-400 hover:bg-white hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form review */}
        <form onSubmit={handleSubmitReview} className="p-6 space-y-4">
          <div className="bg-slate-50 p-3.5 rounded-md border border-slate-200/80 space-y-2 text-xs">
            <p><span className="font-semibold text-slate-600">Cán bộ đề nghị:</span> <span className="font-bold text-slate-900 text-sm">{selectedRequest.requesterName}</span></p>
            <p><span className="font-semibold text-slate-600">Tiêu đề:</span> <span className="font-medium text-slate-800">{selectedRequest.requestTitle}</span></p>
            {selectedRequest.requestDescription && (
              <p><span className="font-semibold text-slate-600">Giải trình:</span> <span className="italic text-slate-700">"{selectedRequest.requestDescription}"</span></p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {reviewAction === 'APPROVED' ? 'Ý kiến phê duyệt của Trưởng đơn vị:' : 'Lý do từ chối (bắt buộc để gửi cán bộ): *'}
            </label>
            <textarea
              rows={3}
              required={reviewAction === 'REJECTED'}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder={
                reviewAction === 'APPROVED'
                  ? 'Nhập ý kiến thẩm định (VD: Đã đối chiếu văn bằng gốc hợp lệ, đồng ý cập nhật)...'
                  : 'Nêu rõ lý do từ chối (VD: Bản scan văn bằng bị mờ, cần bổ sung bản công chứng)...'
              }
              className="w-full rounded-md border border-slate-200 px-3 py-2 text-xs sm:text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/10"
            />
          </div>

          {reviewAction === 'APPROVED' && (
            <div className="flex items-start gap-2 p-2.5 rounded-md bg-emerald-50 text-emerald-800 text-xs border border-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
              <span>Sau khi phê duyệt, dữ liệu mới sẽ được cập nhật trực tiếp vào hồ sơ lý lịch.</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setReviewModalOpen(false)}
              className="rounded-md border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={submittingReview}
              className={`inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-bold text-white shadow-xs transition disabled:opacity-50 ${
                reviewAction === 'APPROVED' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
              }`}
            >
              {submittingReview && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
              <span>{reviewAction === 'APPROVED' ? 'Xác nhận phê duyệt' : 'Xác nhận từ chối'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
