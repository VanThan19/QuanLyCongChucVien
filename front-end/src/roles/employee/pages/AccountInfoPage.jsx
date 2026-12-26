import { useState, useEffect } from 'react'
import {
  CheckCircle2, LogOut,
  KeyRound, Send, X
} from 'lucide-react'
import { useAuth } from '@/shared/auth/useAuth'
import { useToast } from '@/shared/toast/ToastContext'
import EnterpriseHeader from '@/shared/components/EnterpriseHeader'
import ChangePasswordModal from '@/shared/components/ChangePasswordModal'
import { resolveEmployeeId } from '@/shared/api/personalProfileApi'
import { getStaffRecord } from '@/shared/api/staffRecordApi'
import { createProfileUpdateRequest } from '@/shared/api/profileUpdateRequestApi'
import { fetchCurrentAccount } from '@/shared/api/accountApi'
import { useNavigate } from 'react-router-dom'

export default function AccountInfoPage() {
  const { user, token, logout } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const [userData, setUserData] = useState(null)
  const [profileData, setProfileData] = useState(null)
  const [employeeId, setEmployeeId] = useState(null)
  const [submittingContact, setSubmittingContact] = useState(false)
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false)

  // Modal đề nghị thay đổi liên hệ
  const [contactModal, setContactModal] = useState({
    isOpen: false,
    type: '', // 'email' | 'phone' | 'address'
    title: '',
    value: '',
    reason: '',
    password: '',
  })

  useEffect(() => {
    async function loadData() {
      if (!token) return
      try {
        // 1. Tải thông tin tài khoản trực tiếp từ API GET /api/auth/me (dữ liệu thật từ bảng Users)
        try {
          const me = await fetchCurrentAccount(token)
          if (me) {
            setUserData(me)
          }
        } catch {
          // Nếu API /api/auth/me chưa nạp lại kịp trên backend đang chạy, sử dụng dữ liệu user từ session
        }

        // 2. Tải thông tin hồ sơ cá nhân (EmployeeProfiles)
        let empId = Number(user?.employeeId)
        if (!Number.isInteger(empId) || empId <= 0) {
          empId = await resolveEmployeeId(user, token)
        }
        if (empId) {
          setEmployeeId(empId)
          const res = await getStaffRecord(empId, token)
          setProfileData(res?.profile || {})
        }
      } catch (err) {
        console.error('Không thể tải thông tin hồ sơ cho tài khoản:', err)
      }
    }
    loadData()
  }, [user, token])

  function handleLogout() {
    logout()
    navigate('/dang-nhap', { replace: true })
  }

  function openContactModal(type, title, currentValue) {
    setContactModal({
      isOpen: true,
      type,
      title,
      value: currentValue || '',
      reason: '',
      password: '',
    })
  }

  async function submitContactRequest(e) {
    e.preventDefault()
    if (!contactModal.value.trim()) {
      toast.error('Vui lòng nhập giá trị mới.')
      return
    }
    if (!contactModal.password) {
      toast.error('Vui lòng nhập mật khẩu tài khoản để xác minh danh tính.')
      return
    }
    if (!employeeId) {
      toast.error('Chưa xác định được mã hồ sơ cán bộ.')
      return
    }

    const fieldLabel =
      contactModal.type === 'email'
        ? 'Email'
        : contactModal.type === 'phone'
        ? 'Số điện thoại'
        : 'Địa chỉ liên hệ'
    const currentValue =
      contactModal.type === 'email'
        ? emailValue
        : contactModal.type === 'phone'
        ? phoneValue
        : addressValue

    setSubmittingContact(true)
    try {
      await createProfileUpdateRequest(
        employeeId,
        {
          field: fieldLabel,
          currentValue: currentValue || 'Chưa cập nhật',
          requestedValue: contactModal.value.trim(),
          verifyPassword: contactModal.password,
          reason: contactModal.reason.trim() || `Đề nghị cập nhật ${fieldLabel.toLowerCase()} từ trang Thông tin tài khoản`,
        },
        token
      )
      toast.success(
        `Đã gửi yêu cầu cập nhật ${contactModal.title.toLowerCase()} lên hệ thống xét duyệt!`
      )
      setContactModal({ isOpen: false, type: '', title: '', value: '', reason: '', password: '' })
    } catch (err) {
      toast.error(err?.message || 'Không thể gửi yêu cầu cập nhật thông tin liên hệ.')
    } finally {
      setSubmittingContact(false)
    }
  }

  // Dữ liệu hợp nhất từ Bảng Users (CSDL) và Hồ sơ cán bộ
  const currentUserId = userData?.userId || user?.userId
  const currentUsername = userData?.username || user?.username || '—'
  const currentFullName = userData?.fullName || profileData?.fullName || user?.fullName || '—'
  const currentEmployeeCode = profileData?.employeeCode || profileData?.identityNumber || currentUsername
  const currentUnitName = userData?.unitName || profileData?.unitName || profileData?.workingUnit || 'Chưa có đơn vị'
  const currentPosition = profileData?.currentPosition || 'Chưa cập nhật chức vụ'
  const isAccountActive = userData?.active ?? user?.active ?? true

  // Định dạng ngày tạo tài khoản chính xác từ CSDL (CreatedAt)
  const rawCreatedAt = userData?.createdAt || user?.createdAt
  const createdAtFormatted = rawCreatedAt
    ? new Date(rawCreatedAt).toLocaleString('vi-VN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Chưa có thông tin'

  // Định dạng ngày đăng nhập gần nhất chính xác từ CSDL (LastLoginAt)
  const rawLastLoginAt = userData?.lastLoginAt || user?.lastLoginAt
  const lastLoginFormatted = rawLastLoginAt
    ? new Date(rawLastLoginAt).toLocaleString('vi-VN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : 'Vừa đăng nhập'

  // Thông tin liên hệ thật từ CSDL
  const emailValue = userData?.email || user?.email || profileData?.email || ''
  const phoneValue = userData?.phone || user?.phone || profileData?.phone || ''
  const addressValue = profileData?.contactAddress || profileData?.permanentAddress || profileData?.currentAddress || ''

  return (
    <div className="min-h-screen bg-gray-50/50 pb-10">
      <EnterpriseHeader
        title="Thông tin tài khoản & Bảo mật"
        actions={
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center rounded-md border px-2 py-1 text-xs font-medium ${
                isAccountActive
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : 'border-red-300 bg-red-50 text-red-800'
              }`}
            >
              {isAccountActive ? 'Đang hoạt động' : 'Bị khóa'}
            </span>
            <button
              type="button"
              onClick={() => setIsPasswordModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Đổi mật khẩu
            </button>
          </div>
        }
      />

      <main className="px-4 py-4 sm:px-6">
        <div className="mx-auto max-w-[1060px] space-y-4">

          {/* =========================================================================
              1. THÔNG TIN TÀI KHOẢN (TRÍCH XUẤT TỪ CSDL)
             ========================================================================= */}
          <section className="overflow-hidden border border-gray-200 bg-white">
            <div className="flex items-center justify-between border-b border-gray-200 bg-gray-100 px-4 py-2">
              <div>
                <h2 className="text-[13px] font-semibold tracking-wide text-gray-800 uppercase">
                  1. Thông tin định danh tài khoản
                </h2>
              </div>
            </div>

            <div className="p-4">
              {/* Profile tóm tắt */}
              <div className="mb-4 flex flex-col gap-3 border border-gray-200 bg-gray-50/70 p-3 sm:flex-row sm:items-center">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-blue-700 text-sm font-semibold text-white">
                  {currentFullName.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate text-sm font-semibold text-gray-900">
                      {currentFullName}
                    </h3>
                    <span className="rounded-md border border-gray-300 bg-white px-1.5 py-0.5 font-mono text-xs font-medium text-gray-700">
                      @{currentUsername}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-gray-600">
                    {currentPosition} · {currentUnitName}
                  </p>
                  <p className="mt-0.5 text-xs text-gray-500">
                    Mã cán bộ: <span className="font-semibold text-gray-800">{currentEmployeeCode}</span>
                  </p>
                </div>
              </div>

              {/* Lưới 9 trường thông tin */}
              <div className="grid grid-cols-1 gap-px border border-gray-200 bg-gray-200 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                <div className="bg-white p-3">
                  <span className="text-gray-500 font-medium">Mã tài khoản:</span>
                  <p className="mt-0.5 font-semibold text-gray-900 text-[13px]">
                    {currentUserId ? `TK-${String(currentUserId).padStart(6, '0')}` : '—'}
                  </p>
                </div>

                <div className="bg-white p-3">
                  <span className="text-gray-500 font-medium">Tên đăng nhập:</span>
                  <p className="mt-0.5 font-semibold text-gray-900 text-[13px] font-mono">
                    {currentUsername}
                  </p>
                </div>

                <div className="bg-white p-3">
                  <span className="text-gray-500 font-medium">Họ và tên:</span>
                  <p className="mt-0.5 font-semibold text-gray-900 text-[13px]">
                    {currentFullName}
                  </p>
                </div>

                <div className="bg-white p-3">
                  <span className="text-gray-500 font-medium">Mã cán bộ:</span>
                  <p className="mt-0.5 font-semibold text-gray-900 text-[13px] font-mono">
                    {currentEmployeeCode}
                  </p>
                </div>

                <div className="bg-white p-3">
                  <span className="text-gray-500 font-medium">Vai trò hệ thống:</span>
                  <div className="mt-1">
                    <span className="inline-flex rounded-md border border-gray-300 bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-800">
                      CÁN BỘ
                    </span>
                  </div>
                </div>

                <div className="bg-white p-3">
                  <span className="text-gray-500 font-medium">Đơn vị công tác:</span>
                  <p className="mt-0.5 truncate font-semibold text-gray-900 text-[13px]" title={currentUnitName}>
                    {currentUnitName}
                  </p>
                </div>

                <div className="bg-white p-3">
                  <span className="text-gray-500 font-medium">Chức vụ hiện tại:</span>
                  <p className="mt-0.5 font-semibold text-gray-900 text-[13px]">
                    {currentPosition}
                  </p>
                </div>

                <div className="bg-white p-3">
                  <span className="text-gray-500 font-medium">Trạng thái tài khoản:</span>
                  <div className="mt-0.5 flex items-center gap-1.5 text-emerald-700 font-semibold text-[13px]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    <span>{isAccountActive ? 'Đang hoạt động' : 'Đã bị khóa'}</span>
                  </div>
                </div>

                <div className="bg-white p-3">
                  <span className="text-gray-500 font-medium">Ngày tạo tài khoản:</span>
                  <p className="mt-0.5 font-semibold text-gray-900 text-[13px]">
                    {createdAtFormatted}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* =========================================================================
              2. THÔNG TIN LIÊN HỆ
             ========================================================================= */}
          <section className="overflow-hidden border border-gray-200 bg-white">
            <div className="border-b border-gray-200 bg-gray-100 px-4 py-2">
              <h2 className="text-[13px] font-semibold tracking-wide text-gray-800 uppercase">
                2. Thông tin liên hệ
              </h2>
            </div>

            <div className="space-y-4 p-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {/* Email */}
                <div className="border border-gray-200 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-gray-500">Hộp thư điện tử:</span>
                  </div>
                  <p className="mt-1.5 break-all text-[13px] font-semibold text-gray-900">
                    {emailValue || 'Chưa cập nhật email trong CSDL'}
                  </p>
                  <button
                    type="button"
                    onClick={() => openContactModal('email', 'Email', emailValue)}
                    className="mt-2.5 text-xs font-medium text-blue-700 hover:underline"
                  >
                    Đề nghị đổi Email
                  </button>
                </div>

                {/* Số điện thoại */}
                <div className="border border-gray-200 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-gray-500">Số điện thoại liên hệ:</span>
                  </div>
                  <p className="mt-1.5 text-[13px] font-semibold text-gray-900">
                    {phoneValue || 'Chưa cập nhật số điện thoại'}
                  </p>
                  <button
                    type="button"
                    onClick={() => openContactModal('phone', 'Số điện thoại', phoneValue)}
                    className="mt-2.5 text-xs font-medium text-blue-700 hover:underline"
                  >
                    Đề nghị đổi Số điện thoại
                  </button>
                </div>

                {/* Địa chỉ liên hệ */}
                <div className="border border-gray-200 p-3.5 sm:col-span-2 lg:col-span-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-gray-500">Địa chỉ liên hệ:</span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-[13px] font-medium text-gray-900" title={addressValue}>
                    {addressValue || 'Chưa cập nhật trong hồ sơ'}
                  </p>
                  <button
                    type="button"
                    onClick={() => openContactModal('address', 'Địa chỉ liên hệ', addressValue)}
                    className="mt-2.5 text-xs font-medium text-blue-700 hover:underline"
                  >
                    Cập nhật Địa chỉ
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* =========================================================================
              3. ĐĂNG NHẬP & BẢO MẬT
             ========================================================================= */}
          <section className="overflow-hidden border border-gray-200 bg-white">
            <div className="border-b border-gray-200 bg-gray-100 px-4 py-2">
              <h2 className="text-[13px] font-semibold tracking-wide text-gray-800 uppercase">
                3. Đăng nhập & bảo mật
              </h2>
            </div>

            <div className="space-y-4 p-4">
              <p className="text-xs text-gray-500">
                Đăng nhập gần nhất:{' '}
                <span className="text-[13px] font-semibold text-gray-900">{lastLoginFormatted}</span>
              </p>

              {/* Các thao tác bảo mật quan trọng */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-200 pt-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPasswordModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    <span>Đổi mật khẩu tài khoản</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Đăng xuất khỏi hệ thống</span>
                </button>
              </div>
            </div>
          </section>

        </div>
      </main>

      {/* Modal Đổi mật khẩu */}
      <ChangePasswordModal
        isOpen={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
      />

      {/* Modal Đề nghị thay đổi thông tin liên hệ */}
      {contactModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-md bg-white p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                Đề nghị cập nhật {contactModal.title}
              </h3>
              <button
                type="button"
                onClick={() => setContactModal({ ...contactModal, isOpen: false })}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={submitContactRequest} className="mt-4 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {contactModal.title} mới: <span className="text-red-500">*</span>
                </label>
                <input
                  type={contactModal.type === 'email' ? 'email' : 'text'}
                  required
                  value={contactModal.value}
                  onChange={(e) => setContactModal({ ...contactModal, value: e.target.value })}
                  placeholder={`Nhập ${contactModal.title.toLowerCase()} mới`}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Lý do thay đổi:
                </label>
                <textarea
                  rows={2}
                  value={contactModal.reason}
                  onChange={(e) => setContactModal({ ...contactModal, reason: e.target.value })}
                  placeholder="Ví dụ: Cập nhật số điện thoại hoặc email liên hệ mới..."
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="rounded-md bg-amber-50 border border-amber-200 p-3 text-amber-900">
                <label className="block font-semibold mb-1">
                  Mật khẩu hiện tại để xác minh danh tính: <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  required
                  value={contactModal.password}
                  onChange={(e) => setContactModal({ ...contactModal, password: e.target.value })}
                  placeholder="Nhập mật khẩu tài khoản"
                  className="w-full rounded-md border border-amber-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-amber-500 focus:outline-none"
                />
                <p className="mt-1 text-xs text-amber-700">
                  Thông tin này liên quan đến an toàn tài khoản nên yêu cầu cán bộ xác thực mật khẩu trước khi gửi đề nghị.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setContactModal({ ...contactModal, isOpen: false })}
                  className="rounded-md border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={submittingContact}
                  className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-50 transition"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{submittingContact ? 'Đang gửi...' : 'Gửi đề nghị'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
