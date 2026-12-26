import {
  X,
  Clock,
  Unlock,
  Lock,
  CheckSquare,
  Building2,
} from 'lucide-react'
import { formatDateTime } from '@/shared/utils/date'

export default function UnlockProfileModal({
  unlockTargetMode,
  selectedStaffForUnlock,
  selectedStaffIds,
  totalElements,
  unitInfo,
  user,
  setUnlockModalOpen,
  setUnlockDays,
  unlockDays,
  unlockReason,
  setUnlockReason,
  submittingUnlock,
  handleLockNow,
  handleConfirmUnlock,
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="w-full max-w-lg rounded-md bg-white p-6 shadow-2xl border border-slate-100">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className={`p-2 rounded-md ${
              unlockTargetMode === 'SINGLE' && selectedStaffForUnlock?.isEditWindowActive
                ? 'bg-amber-100 text-amber-700'
                : unlockTargetMode === 'ALL_UNIT'
                ? 'bg-blue-100 text-blue-700'
                : 'bg-blue-100 text-blue-700'
            }`}>
              {unlockTargetMode === 'SINGLE' && selectedStaffForUnlock?.isEditWindowActive ? (
                <Lock className="h-5 w-5" />
              ) : (
                <Unlock className="h-5 w-5" />
              )}
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {unlockTargetMode === 'SINGLE'
                  ? (selectedStaffForUnlock?.isEditWindowActive ? 'Quản lý cổng chỉnh sửa hồ sơ' : 'Mở cổng chỉnh sửa hồ sơ có thời hạn')
                  : unlockTargetMode === 'SELECTED'
                  ? `Mở cổng chỉnh sửa (${selectedStaffIds.length} cán bộ đã chọn)`
                  : `Mở cổng chỉnh sửa TOÀN BỘ ĐƠN VỊ`}
              </h3>
              <p className="text-xs text-slate-500">
                {unlockTargetMode === 'SINGLE'
                  ? `Cán bộ: ${selectedStaffForUnlock?.fullName || '---'} (${selectedStaffForUnlock?.staffCode || '---'})`
                  : unlockTargetMode === 'SELECTED'
                  ? `Áp dụng cho ${selectedStaffIds.length} cán bộ đang được chọn trong danh sách`
                  : `Áp dụng cho toàn bộ ${totalElements} cán bộ thuộc ${unitInfo?.unitName || user?.unitName || 'đơn vị'}`}
              </p>
            </div>
          </div>
          <button
            onClick={() => setUnlockModalOpen(false)}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {unlockTargetMode === 'SINGLE' && selectedStaffForUnlock?.isEditWindowActive ? (
            <div className="rounded-md border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900">
              <div className="flex items-center gap-2 font-bold text-amber-950">
                <Clock className="h-4 w-4 text-amber-600 animate-spin" />
                Cổng chỉnh sửa hiện đang MỞ
              </div>
              <p className="mt-1">
                Thời hạn đến: <strong>{formatDateTime(selectedStaffForUnlock.editWindowUntil)}</strong>
                {selectedStaffForUnlock.remainingDays > 0 ? ` (Còn ${selectedStaffForUnlock.remainingDays} ngày)` : ` (Còn ${selectedStaffForUnlock.remainingHours || 0} giờ)`}.
              </p>
              {selectedStaffForUnlock.editUnlockReason && (
                <p className="mt-0.5 text-slate-600">Lý do: &quot;{selectedStaffForUnlock.editUnlockReason}&quot;</p>
              )}
              <p className="mt-2 text-xs text-amber-800">
                Bạn có thể gia hạn thêm thời gian hoặc chủ động KHÓA NGAY bên dưới.
              </p>
            </div>
          ) : unlockTargetMode === 'ALL_UNIT' ? (
            <div className="rounded-md border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-amber-900">
              <div className="flex items-center gap-2 font-bold text-amber-950">
                <Building2 className="h-4 w-4 text-amber-700" />
                Chế độ áp dụng toàn bộ đơn vị
              </div>
              <p className="mt-1">
                Hệ thống sẽ mở cổng chỉnh sửa cho <strong>cán bộ</strong> trong {unitInfo?.unitName || user?.unitName}, trừ hồ sơ của chính bạn. Cán bộ sẽ có thể tự bổ sung lý lịch, cập nhật văn bằng và thông tin trong thời hạn quy định.
              </p>
            </div>
          ) : unlockTargetMode === 'SELECTED' ? (
            <div className="rounded-md border border-blue-200 bg-blue-50/80 p-3.5 text-xs text-blue-900">
              <div className="flex items-center gap-2 font-bold text-blue-950">
                <CheckSquare className="h-4 w-4 text-blue-700" />
                Chế độ áp dụng cho cán bộ đã chọn ({selectedStaffIds.length} người)
              </div>
              <p className="mt-1">
                Chỉ những cán bộ đang được tích chọn mới được mở cổng chỉnh sửa hồ sơ.
              </p>
            </div>
          ) : (
            <div className="rounded-md border border-blue-100 bg-blue-50/60 p-3 text-xs text-blue-800">
              Hồ sơ sau khi được duyệt sẽ khóa chỉnh sửa để đảm bảo tính pháp lý. Khi mở quyền này, cán bộ có thể trực tiếp cập nhật, bổ sung các thông tin trong hồ sơ. Sau khi hết thời hạn, hệ thống sẽ tự động khóa lại.
            </div>
          )}

          {/* Chọn số ngày hoặc thời hạn */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Thời hạn mở quyền chỉnh sửa
            </label>
            <div className="grid grid-cols-4 gap-2 mb-2">
              {[3, 7, 14, 30].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setUnlockDays(d)}
                  className={`py-2 text-xs font-semibold rounded-md border transition ${
                    unlockDays === d
                      ? 'border-blue-600 bg-blue-50 text-blue-700 ring-2 ring-blue-500/20'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {d} ngày
                </button>
              ))}
            </div>
          </div>

          {/* Lý do mở quyền */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Lý do mở quyền chỉnh sửa
            </label>
            <input
              type="text"
              value={unlockReason}
              onChange={(e) => setUnlockReason(e.target.value)}
              placeholder="Ví dụ: Cập nhật bằng cấp, rà soát hồ sơ theo yêu cầu..."
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between gap-3 pt-4 border-t border-slate-100">
          {unlockTargetMode === 'SINGLE' && selectedStaffForUnlock?.isEditWindowActive ? (
            <button
              type="button"
              disabled={submittingUnlock}
              onClick={handleLockNow}
              className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition"
            >
              <Lock className="h-4 w-4" />
              {submittingUnlock ? 'Đang khóa...' : 'Khóa cổng ngay'}
            </button>
          ) : unlockTargetMode === 'ALL_UNIT' ? (
            <button
              type="button"
              disabled={submittingUnlock}
              onClick={handleLockNow}
              className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition"
              title="Khóa ngay quyền sửa của toàn bộ đơn vị"
            >
              <Lock className="h-4 w-4" />
              {submittingUnlock ? 'Đang khóa...' : 'Khóa toàn đơn vị'}
            </button>
          ) : <div />}

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={submittingUnlock}
              onClick={() => setUnlockModalOpen(false)}
              className="rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
            >
              Đóng
            </button>
            <button
              type="button"
              disabled={submittingUnlock}
              onClick={handleConfirmUnlock}
              className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 shadow-sm transition"
            >
              <Unlock className="h-4 w-4" />
              {submittingUnlock
                ? 'Đang xử lý...'
                : unlockTargetMode === 'SINGLE'
                ? (selectedStaffForUnlock?.isEditWindowActive ? 'Cập nhật thời hạn' : `Mở quyền (${unlockDays} ngày)`)
                : `Xác nhận mở (${unlockDays} ngày)`}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
