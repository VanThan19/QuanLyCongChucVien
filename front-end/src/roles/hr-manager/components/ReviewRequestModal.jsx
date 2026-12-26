import {
  CheckCircle2,
  AlertTriangle,
  Check,
  X,
} from 'lucide-react'
import RequestedChangePreview from '@/shared/components/RequestedChangePreview'

export default function ReviewRequestModal({
  reviewAction,
  setReviewModalOpen,
  selectedRequest,
  reviewNote,
  setReviewNote,
  submittingReview,
  handleConfirmReview,
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 duration-200">
      <div className="bg-white rounded-md shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden flex flex-col">
        <div
          className={`px-6 py-4 border-b text-white flex items-center justify-between ${
            reviewAction === 'APPROVED' ? 'bg-emerald-700' : 'bg-rose-700'
          }`}
        >
          <h3 className="font-semibold text-base flex items-center gap-2">
            {reviewAction === 'APPROVED' ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : (
              <AlertTriangle className="w-5 h-5" />
            )}
            {reviewAction === 'APPROVED' ? 'Phê duyệt cập nhật hồ sơ' : 'Từ chối cập nhật hồ sơ'}
          </h3>
          <button
            onClick={() => setReviewModalOpen(false)}
            className="p-1 rounded-md hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="text-sm text-slate-600">
            Cán bộ:{' '}
            <span className="font-bold text-slate-800">
              {selectedRequest.requesterName || selectedRequest.employeeName || `CB #${selectedRequest.employeeId}`}
            </span>
          </div>

          <RequestedChangePreview request={selectedRequest} />

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Ý kiến thẩm định / Ghi chú của Trưởng phòng TCCB:
            </label>
            <textarea
              rows={4}
              value={reviewNote}
              onChange={(e) => setReviewNote(e.target.value)}
              placeholder="Nhập ghi chú phản hồi cho cán bộ..."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none"
            />
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setReviewModalOpen(false)}
              disabled={submittingReview}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-md transition"
            >
              Hủy bỏ
            </button>
            <button
              type="button"
              onClick={handleConfirmReview}
              disabled={submittingReview}
              className={`px-5 py-2 text-xs font-semibold text-white rounded-md shadow-xs transition flex items-center gap-2 ${
                reviewAction === 'APPROVED'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-rose-600 hover:bg-rose-700'
              }`}
            >
              {submittingReview ? (
                'Đang xử lý...'
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  Xác nhận {reviewAction === 'APPROVED' ? 'Phê duyệt' : 'Từ chối'}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
