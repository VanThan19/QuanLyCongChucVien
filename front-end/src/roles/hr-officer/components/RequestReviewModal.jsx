import { X } from 'lucide-react'
import RequestedChangePreview from '@/shared/components/RequestedChangePreview'

export default function RequestReviewModal({
  reviewAction,
  setReviewModalOpen,
  selectedRequest,
  reviewNote,
  setReviewNote,
  submittingReview,
  handleConfirmReview,
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-md rounded-md bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h3 className="font-bold text-slate-900 text-base">
            {reviewAction === 'APPROVED' ? 'Thẩm tra phê duyệt hồ sơ' : 'Từ chối đề nghị bổ sung'}
          </h3>
          <button onClick={() => setReviewModalOpen(false)} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-xs text-slate-700">
          <p>Cán bộ đề nghị: <strong className="text-slate-900">{selectedRequest.requesterName}</strong></p>
          <p>Đơn vị: <strong>{selectedRequest.unitName}</strong></p>
          <RequestedChangePreview request={selectedRequest} />

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Ý kiến thẩm tra của Chuyên viên TCCB:
            </label>
            <textarea
              rows={3}
              value={reviewNote}
              onChange={(e) => setReviewNote(e.target.value)}
              placeholder="Ghi rõ kết quả đối chiếu hồ sơ gốc..."
              className="w-full rounded-md border border-slate-200 p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setReviewModalOpen(false)}
            className="px-4 py-2 rounded-md border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            disabled={submittingReview}
            onClick={handleConfirmReview}
            className={`px-4 py-2 rounded-md text-xs font-semibold text-white transition ${
              reviewAction === 'APPROVED' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-rose-600 hover:bg-rose-700'
            }`}
          >
            {submittingReview ? 'Đang lưu...' : reviewAction === 'APPROVED' ? 'Xác nhận phê duyệt' : 'Xác nhận từ chối'}
          </button>
        </div>
      </div>
    </div>
  )
}
