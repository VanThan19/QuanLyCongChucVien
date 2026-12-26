import { Send } from 'lucide-react'

export default function ConfirmSubmitModal({
  selectedYear,
  realTimeStats,
  setConfirmSubmitModalOpen,
  submitting,
  handleSubmitToTccb,
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
      <div className="relative w-full max-w-lg overflow-hidden rounded-md bg-white shadow-xl border border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-100 bg-blue-50/70 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-blue-600 text-white">
              <Send className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Xác nhận nộp kết quả đánh giá năm {selectedYear}
              </h3>
              <p className="text-xs text-slate-500">
                Gửi biên bản họp xét thi đua lên Phòng Tổ chức Cán bộ
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-4">
          <div className="rounded-md bg-slate-50 p-4 border border-slate-200/80 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Tổng số cán bộ đơn vị:</span>
              <span className="font-bold text-slate-800">{realTimeStats.total} cán bộ</span>
            </div>
            <div className="flex justify-between">
              <span className="text-blue-700 font-semibold">Hoàn thành xuất sắc:</span>
              <span className="font-bold text-blue-700">
                {realTimeStats.excellent} ({realTimeStats.excellentPercentage}%)
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-emerald-700 font-semibold">Hoàn thành tốt:</span>
              <span className="font-bold text-emerald-700">{realTimeStats.good}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-amber-700 font-semibold">Hoàn thành nhiệm vụ:</span>
              <span className="font-bold text-amber-700">{realTimeStats.satisfactory}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-rose-700 font-semibold">Không hoàn thành:</span>
              <span className="font-bold text-rose-700">{realTimeStats.unsatisfactory}</span>
            </div>
          </div>

          <div className="rounded-md bg-blue-50/80 p-3.5 border border-blue-200/80 text-xs text-blue-800">
            <p className="font-semibold mb-1">Quy định thẩm định:</p>
            <p>
              Sau khi nộp, Phòng Tổ chức Cán bộ và Hội đồng Thi đua - Khen thưởng cấp cơ quan sẽ thẩm định dựa trên biên bản họp đơn vị và tổng hợp trình Thủ trưởng cơ quan phê duyệt chính thức.
            </p>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setConfirmSubmitModalOpen(false)}
              disabled={submitting}
              className="rounded-md border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              Hủy bỏ
            </button>
            <button
              type="button"
              onClick={handleSubmitToTccb}
              disabled={submitting}
              className="rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs active:scale-95 transition"
            >
              {submitting ? 'Đang gửi...' : 'Xác nhận gửi lên phòng TCCB'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
