import { X } from 'lucide-react'
import { STAFF_CATEGORIES } from '@/shared/data/staffCategory'
import { profileStatus } from '@/shared/data/profileStatus'
import {
  QUALIFICATIONS,
} from '@/roles/hr-officer/utils/officerHelpers'

export default function StaffFormModal({
  editingStaff,
  setShowStaffFormModal,
  setEditingStaff,
  handleSubmitStaffForm,
  staffForm,
  setStaffForm,
  units,
  submittingStaffForm,
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-md bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {editingStaff ? 'Cập nhật hồ sơ cán bộ' : 'Thêm mới hồ sơ cán bộ'}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowStaffFormModal(false)
              setEditingStaff(null)
            }}
            className="text-slate-400 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmitStaffForm} className="mt-4 space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Đơn vị công tác *</label>
              <select
                required
                disabled={Boolean(editingStaff)}
                value={staffForm.unitId}
                onChange={(e) => setStaffForm({ ...staffForm, unitId: e.target.value })}
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-xs bg-white focus:border-blue-600 focus:outline-none disabled:bg-slate-100 disabled:text-slate-600"
              >
                <option value="">-- Chọn đơn vị --</option>
                {units.map((u) => (
                  <option key={u.unitId} value={u.unitId}>
                    {u.unitCode} - {u.unitName}
                  </option>
                ))}
              </select>
              {editingStaff && (
                <p className="mt-1 text-slate-500">Đổi đơn vị bằng quyết định điều chuyển của Trưởng phòng TCCB.</p>
              )}
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Mã cán bộ *</label>
              <input
                type="text"
                required
                value={staffForm.employeeCode}
                onChange={(e) => setStaffForm({ ...staffForm, employeeCode: e.target.value })}
                placeholder="VD: CB01099"
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-xs font-mono focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Họ và tên khai sinh *</label>
              <input
                type="text"
                required
                value={staffForm.birthName}
                onChange={(e) => setStaffForm({ ...staffForm, birthName: e.target.value })}
                placeholder="VD: Nguyễn Văn An"
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Số CCCD</label>
              <input
                type="text"
                value={staffForm.identityNumber}
                onChange={(e) => setStaffForm({ ...staffForm, identityNumber: e.target.value })}
                placeholder="VD: 038089001234"
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-xs font-mono focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Giới tính</label>
              <select
                value={staffForm.gender}
                onChange={(e) => setStaffForm({ ...staffForm, gender: e.target.value })}
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-xs bg-white focus:border-blue-600 focus:outline-none"
              >
                <option value="">-- Chọn --</option>
                <option value="Nam">Nam</option>
                <option value="Nữ">Nữ</option>
                <option value="Khác">Khác</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Ngày sinh</label>
              <input
                type="date"
                value={staffForm.dateOfBirth}
                onChange={(e) => setStaffForm({ ...staffForm, dateOfBirth: e.target.value })}
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nơi sinh</label>
              <input
                type="text"
                maxLength={500}
                value={staffForm.birthPlace}
                onChange={(e) => setStaffForm({ ...staffForm, birthPlace: e.target.value })}
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Quê quán</label>
              <input
                type="text"
                maxLength={500}
                value={staffForm.hometown}
                onChange={(e) => setStaffForm({ ...staffForm, hometown: e.target.value })}
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Hộ khẩu thường trú</label>
              <input
                type="text"
                maxLength={500}
                value={staffForm.permanentAddress}
                onChange={(e) => setStaffForm({ ...staffForm, permanentAddress: e.target.value })}
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Chức vụ hiện tại</label>
              <input
                type="text"
                value={staffForm.currentPosition}
                onChange={(e) => setStaffForm({ ...staffForm, currentPosition: e.target.value })}
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="staff-category" className="block font-semibold text-slate-700 mb-1">Loại cán bộ *</label>
              <select
                id="staff-category"
                required
                value={staffForm.staffCategory}
                onChange={(e) => setStaffForm({ ...staffForm, staffCategory: e.target.value })}
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-xs bg-white focus:border-blue-600 focus:outline-none"
              >
                <option value="">-- Chọn --</option>
                {STAFF_CATEGORIES.map((item) => (
                  <option key={item.value} value={item.value}>{item.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Ngạch</label>
              <input
                type="text"
                value={staffForm.civilServiceRank}
                onChange={(e) => setStaffForm({ ...staffForm, civilServiceRank: e.target.value })}
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Mã ngạch</label>
              <input
                type="text"
                value={staffForm.rankCode}
                onChange={(e) => setStaffForm({ ...staffForm, rankCode: e.target.value })}
                placeholder={staffForm.staffCategory === 'CONG_CHUC' ? 'VD: 01.003' : 'VD: V.07.01.03'}
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-xs font-mono focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Trình độ chuyên môn</label>
              <select
                value={staffForm.highestQualification}
                onChange={(e) => setStaffForm({ ...staffForm, highestQualification: e.target.value })}
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-xs bg-white focus:border-blue-600 focus:outline-none"
              >
                <option value="">-- Chọn --</option>
                {(staffForm.highestQualification && !QUALIFICATIONS.includes(staffForm.highestQualification)
                  ? [staffForm.highestQualification, ...QUALIFICATIONS]
                  : QUALIFICATIONS
                ).map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Ngày tuyển dụng</label>
              <input
                type="date"
                value={staffForm.recruitmentDate}
                onChange={(e) => setStaffForm({ ...staffForm, recruitmentDate: e.target.value })}
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <span className="block font-semibold text-slate-700 mb-1">Trạng thái hồ sơ</span>
              <p className="py-2 text-slate-900">
                {profileStatus(editingStaff?.profileStatus).label}
              </p>
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Công việc chính được giao</label>
              <input
                type="text"
                value={staffForm.mainDuty}
                onChange={(e) => setStaffForm({ ...staffForm, mainDuty: e.target.value })}
                placeholder="VD: Giảng dạy và Nghiên cứu khoa học"
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Nhận xét, đánh giá của cơ quan (in trên mẫu 2C)</label>
              <textarea
                rows={3}
                value={staffForm.agencyAssessment}
                onChange={(e) => setStaffForm({ ...staffForm, agencyAssessment: e.target.value })}
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <p className="text-slate-600">
            Nộp thẩm tra cần đủ: họ tên, ngày sinh, giới tính, nơi sinh, quê quán, hộ khẩu thường trú, số CCCD.
          </p>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setShowStaffFormModal(false)
                setEditingStaff(null)
              }}
              className="rounded-md border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={submittingStaffForm}
              className="rounded-md bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              {submittingStaffForm ? 'Đang lưu...' : (editingStaff ? 'Lưu thay đổi' : 'Tạo hồ sơ')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
