import { useState, useEffect } from 'react'
import { X, User, Building2, AlertTriangle } from 'lucide-react'
import EmployeePicker from '@/shared/components/EmployeePicker'
import { createUser, searchLinkableProfiles, updateUser } from '../api/adminApi'

const ROLE_OPTIONS = [
  { code: 'ADMIN', name: 'Quản trị hệ thống (Admin)', desc: 'Toàn quyền cấu hình hệ thống, tài khoản, đơn vị' },
  { code: 'HR_MANAGER', name: 'Trưởng phòng TCCB', desc: 'Quản trị nhân sự cấp cơ quan, điều chuyển, duyệt thi đua' },
  { code: 'BOARD', name: 'Ban Giám hiệu', desc: 'Phê duyệt kết quả đánh giá, xếp loại trưởng đơn vị' },
  { code: 'UNIT_MANAGER', name: 'Trưởng đơn vị / Trưởng ban', desc: 'Quản trị cán bộ đơn vị, duyệt bổ sung hồ sơ, xếp loại thi đua đơn vị' },
  { code: 'HR_OFFICER', name: 'Chuyên viên nhân sự', desc: 'Nhập liệu, rà soát hồ sơ công chức' },
  { code: 'EMPLOYEE', name: 'Cán bộ, công chức, viên chức', desc: 'Khai và xem hồ sơ 2C, đề nghị bổ sung lý lịch' },
]

/** Hồ sơ đang nối với tài khoản, đúng dạng ô chọn cán bộ cần. */
const linkedProfileOf = (user) =>
  user?.employeeId
    ? {
        employeeId: user.employeeId,
        employeeCode: user.employeeCode,
        birthName: user.employeeName,
        unitId: user.unitId,
      }
    : null

export default function UserModal({ isOpen, onClose, user, units = [], token, onSuccess, isSelf = false }) {
  const isEditing = Boolean(user)
  const [profile, setProfile] = useState(null)
  // Tài khoản nối hồ sơ thì đơn vị luôn theo hồ sơ
  const unitFollowsProfile = Boolean(profile)

  const [formData, setFormData] = useState({
    username: '',
    password: '',
    fullName: '',
    email: '',
    phone: '',
    unitId: '',
    roleCodes: ['EMPLOYEE'],
    active: true,
  })

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (user) {
      setFormData({
        username: user.username || '',
        password: '',
        fullName: user.fullName || '',
        email: user.email || '',
        phone: user.phone || '',
        unitId: user.unitId ? String(user.unitId) : '',
        roleCodes: user.roleCodes || ['EMPLOYEE'],
        active: user.active ?? true,
      })
    } else {
      setFormData({
        username: '',
        password: '',
        fullName: '',
        email: '',
        phone: '',
        unitId: '',
        roleCodes: ['EMPLOYEE'],
        active: true,
      })
    }
    setProfile(linkedProfileOf(user))
    setError(null)
  }, [user, isOpen])

  if (!isOpen) return null

  const needsUnit = formData.roleCodes.some((code) => code === 'EMPLOYEE' || code === 'UNIT_MANAGER')

  const isManager = formData.roleCodes.includes('UNIT_MANAGER')

  const handleProfileChange = (next) => {
    setProfile(next)
    setError(null)
    if (!next) return
    setFormData((prev) => ({
      ...prev,
      unitId: next.unitId ? String(next.unitId) : prev.unitId,
      fullName: prev.fullName.trim() ? prev.fullName : next.birthName || '',
    }))
  }

  const handleRoleToggle = (code) => {
    setFormData((prev) => {
      const exists = prev.roleCodes.includes(code)
      let next = exists ? prev.roleCodes.filter((c) => c !== code) : [...prev.roleCodes, code]
      if (next.length === 0) next = ['EMPLOYEE']
      return { ...prev, roleCodes: next }
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.fullName.trim()) {
      setError('Họ và tên không được để trống')
      return
    }
    if (!isEditing && !formData.username.trim()) {
      setError('Tên đăng nhập không được để trống')
      return
    }
    if (!isEditing && !formData.password.trim()) {
      setError('Mật khẩu khởi tạo không được để trống')
      return
    }
    if (user?.employeeId && !profile) {
      setError('Hãy chọn hồ sơ cán bộ mới, hoặc bấm Giữ hồ sơ đang nối.')
      return
    }

    try {
      setSubmitting(true)
      setError(null)

      if (isEditing) {
        await updateUser(
          user.userId,
          {
            fullName: formData.fullName.trim(),
            email: formData.email.trim() || null,
            phone: formData.phone.trim() || null,
            unitId: !unitFollowsProfile && formData.unitId ? Number(formData.unitId) : null,
            employeeId: profile?.employeeId ?? null,
            active: formData.active,
            roleCodes: formData.roleCodes,
          },
          token
        )
        onSuccess?.('Cập nhật tài khoản người dùng thành công!')
      } else {
        await createUser(
          {
            username: formData.username.trim(),
            password: formData.password.trim(),
            fullName: formData.fullName.trim(),
            email: formData.email.trim() || null,
            phone: formData.phone.trim() || null,
            unitId: !unitFollowsProfile && formData.unitId ? Number(formData.unitId) : null,
            employeeId: profile?.employeeId ?? null,
            roleCodes: formData.roleCodes,
          },
          token
        )
        onSuccess?.('Tạo mới tài khoản người dùng thành công!')
      }
      onClose()
    } catch (err) {
      setError(err?.message || 'Có lỗi xảy ra khi lưu thông tin người dùng')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-xl w-full overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-blue-700 to-indigo-800 text-white">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl backdrop-blur-md">
              <User className="w-5 h-5 text-blue-100" />
            </div>
            <div>
              <h3 className="text-base font-bold">
                {isEditing ? `Chỉnh sửa tài khoản: ${user.username}` : 'Thêm mới tài khoản người dùng'}
              </h3>
              <p className="text-xs text-blue-100">Hệ thống Quản lý Cán bộ Công chức</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-rose-700 text-xs font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Tên đăng nhập */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tên đăng nhập <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                disabled={isEditing}
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                placeholder="Cán bộ dùng mã cán bộ, VD: CB01099"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none disabled:bg-slate-100 disabled:text-slate-500"
              />
              {!isEditing && (
                <p className="mt-1 text-[11px] text-slate-500">
                  Người có vai trò Cán bộ mà tên đăng nhập trùng mã cán bộ thì tự nối vào hồ sơ đó.
                </p>
              )}
            </div>

            {/* Mật khẩu khởi tạo (chỉ khi tạo mới) */}
            {!isEditing ? (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Mật khẩu khởi tạo <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="Tối thiểu 6 ký tự, phải đổi khi đăng nhập"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Trạng thái hoạt động</label>
                <select
                  disabled={isSelf}
                  value={formData.active ? '1' : '0'}
                  onChange={(e) => setFormData({ ...formData, active: e.target.value === '1' })}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none"
                >
                  <option value="1">Đang hoạt động</option>
                  <option value="0">Đã khóa tài khoản</option>
                </select>
              </div>
            )}
          </div>

          {/* Hồ sơ cán bộ của người dùng tài khoản */}
          <div className="text-xs">
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">Hồ sơ cán bộ</span>
            <EmployeePicker
              value={profile}
              onChange={handleProfileChange}
              token={token}
              units={units}
              search={searchLinkableProfiles}
              placeholder="Gõ họ tên hoặc mã cán bộ để chọn hồ sơ..."
              emptyText="Không có hồ sơ nào khớp mà chưa có tài khoản."
            />
            <p className={`mt-1 text-[11px] ${isManager && !profile ? 'text-amber-700' : 'text-slate-500'}`}>
              {isManager && !profile
                ? 'Chưa nối hồ sơ thì Trưởng phòng TCCB không xếp loại được trưởng đơn vị này.'
                : 'Chọn đúng hồ sơ của người dùng tài khoản để người đó xem được hồ sơ của mình.'}
              {user?.employeeId && !profile ? (
                <button
                  type="button"
                  onClick={() => handleProfileChange(linkedProfileOf(user))}
                  className="ml-1 font-semibold text-blue-700 hover:underline"
                >
                  Giữ hồ sơ đang nối
                </button>
              ) : null}
            </p>
          </div>

          {/* Họ và tên */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Họ và tên cán bộ <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={formData.fullName}
              onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              placeholder="VD: TS. Nguyễn Văn An"
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Email */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email công vụ</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="VD: nva@vinhuni.edu.vn"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none"
              />
            </div>

            {/* Số điện thoại */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Số điện thoại</label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="VD: 0912.xxx.xxx"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none"
              />
            </div>
          </div>

          {/* Đơn vị công tác */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Đơn vị / Khoa phòng công tác {needsUnit && <span className="text-rose-500">*</span>}
            </label>
            <div className="relative">
              <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
              <select
                disabled={unitFollowsProfile}
                value={formData.unitId}
                onChange={(e) => setFormData({ ...formData, unitId: e.target.value })}
                className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none disabled:bg-slate-100 disabled:text-slate-500"
              >
                <option value="">-- Chọn đơn vị --</option>
                {units.map((u) => (
                  <option key={u.unitId} value={String(u.unitId)}>
                    {u.unitName} ({u.unitCode})
                  </option>
                ))}
              </select>
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              {unitFollowsProfile
                ? 'Đơn vị theo hồ sơ cán bộ. Muốn đổi, Trưởng phòng TCCB lập quyết định điều chuyển.'
                : isEditing
                ? 'Cán bộ và Trưởng đơn vị bắt buộc có đơn vị.'
                : 'Cán bộ và Trưởng đơn vị bắt buộc có đơn vị. Nếu đã có hồ sơ cùng mã, để trống thì lấy theo hồ sơ.'}
            </p>
          </div>

          {/* Phân quyền vai trò (RBAC) */}
          <div className="pt-2">
            <label className="block text-xs font-bold text-slate-800 mb-2">
              Phân quyền vai trò trong hệ thống (RBAC):
            </label>
            <div className="space-y-2 border border-slate-200 rounded-xl p-3 bg-slate-50">
              {ROLE_OPTIONS.map((opt) => {
                const checked = formData.roleCodes.includes(opt.code)
                return (
                  <label
                    key={opt.code}
                    className={`flex items-start gap-3 p-2.5 rounded-xl border transition cursor-pointer ${
                      checked ? 'bg-blue-50 border-blue-200' : 'bg-white border-slate-200/80 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={isSelf && opt.code === 'ADMIN'}
                      onChange={() => handleRoleToggle(opt.code)}
                      className="mt-0.5 rounded text-blue-600 focus:ring-blue-500"
                    />
                    <div>
                      <div className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                        {opt.name}
                        <span className="font-mono text-[10px] text-slate-500 px-1.5 py-0.2 bg-slate-200/70 rounded">
                          {opt.code}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{opt.desc}</div>
                    </div>
                  </label>
                )
              })}
            </div>
          </div>

          {/* Footer nút */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition flex items-center gap-2 disabled:opacity-50"
            >
              {submitting ? 'Đang lưu...' : isEditing ? 'Lưu Thay Đổi' : 'Tạo Tài Khoản'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

