import { useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  Bell,
  CheckCheck,
  CheckCircle2,
  ExternalLink,
  Info,
  XCircle,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/shared/auth/useAuth'
import { getEmployee, resolveEmployeeId } from '@/roles/employee/api/personalProfileApi'
import { getProfileUpdateRequests } from '@/roles/employee/api/profileUpdateRequestApi'

function formatTime(dateStr) {
  if (!dateStr) return 'Gần đây'
  const date = new Date(dateStr)
  if (isNaN(date.getTime())) return dateStr
  const now = new Date()
  const diffMs = now - date
  const diffMins = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffMins < 1) return 'Vừa xong'
  if (diffMins < 60) return `${diffMins} phút trước`
  if (diffHours < 24) return `${diffHours} giờ trước`
  if (diffDays === 1) return 'Hôm qua'
  if (diffDays < 7) return `${diffDays} ngày trước`

  const d = String(date.getDate()).padStart(2, '0')
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const y = date.getFullYear()
  return `${d}/${m}/${y}`
}

export default function NotificationBell() {
  const { user, token } = useAuth()
  const navigate = useNavigate()
  const [isOpen, setIsOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [readIds, setReadIds] = useState(() => {
    try {
      const saved = localStorage.getItem(`read_notifs_${user?.username || 'guest'}`)
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })
  const menuRef = useRef(null)

  // Đóng dropdown khi nhấp ra ngoài
  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  // Tải danh sách sự kiện và sinh thông báo
  useEffect(() => {
    if (!token || !user) return
    const controller = new AbortController()
    let active = true

    async function fetchNotifications() {
      try {
        let empId = Number(user?.employeeId)
        if (!Number.isInteger(empId) || empId <= 0) {
          empId = await resolveEmployeeId(user, token, controller.signal)
        }
        if (!active || !empId) return

        const [profileRes, requestsRes] = await Promise.allSettled([
          getEmployee(empId, token, controller.signal),
          getProfileUpdateRequests(empId, token, controller.signal),
        ])

        if (!active) return

        const items = []
        const profile = profileRes.status === 'fulfilled' ? profileRes.value : null
        const requests = requestsRes.status === 'fulfilled' ? requestsRes.value : []

        // 1. Thông báo từ vòng đời hồ sơ
        if (profile) {
          if (profile.profileStatus === 'APPROVED') {
            items.push({
              id: `profile-approved-${profile.updatedAt || 'latest'}`,
              type: 'success',
              title: 'Hồ sơ lý lịch đã được duyệt',
              message: 'Hồ sơ Mẫu 2C của bạn đã được Phòng Nhân sự phê duyệt chính thức.',
              time: profile.updatedAt || profile.createdAt,
              link: '/employee/ho-so-ca-nhan/ly-lich-vien-chuc',
            })
          } else if (profile.profileStatus === 'PENDING') {
            items.push({
              id: `profile-pending-${profile.updatedAt || 'latest'}`,
              type: 'info',
              title: 'Hồ sơ đang chờ thẩm tra',
              message: 'Hồ sơ cá nhân đang trong quá trình thẩm tra bởi Phòng Nhân sự.',
              time: profile.updatedAt || profile.createdAt,
              link: '/employee/ho-so-ca-nhan/thong-tin',
            })
          } else if (profile.profileStatus === 'REJECTED') {
            items.push({
              id: `profile-rejected-${profile.updatedAt || 'latest'}`,
              type: 'warning',
              title: 'Hồ sơ cần chỉnh sửa',
              message: profile.rejectReason
                ? `Hồ sơ bị trả lại. Lý do: ${profile.rejectReason}`
                : 'Hồ sơ thẩm tra chưa đạt yêu cầu. Vui lòng kiểm tra và cập nhật lại.',
              time: profile.updatedAt || profile.createdAt,
              link: '/employee/ho-so-ca-nhan/thong-tin',
            })
          }
        }

        // 2. Thông báo từ các yêu cầu bổ sung lý lịch
        for (const req of requests) {
          if (req.rawStatus === 'APPROVED') {
            items.push({
              id: `req-approved-${req.id}`,
              type: 'success',
              title: 'Yêu cầu bổ sung đã được duyệt',
              message: `Yêu cầu "${req.title}" đã được duyệt. Dữ liệu hồ sơ đã được đồng bộ tự động.`,
              time: req.reviewedAt || req.createdAt,
              link: '/employee/ho-so-ca-nhan/bo-sung-ly-lich',
            })
          } else if (req.rawStatus === 'REJECTED') {
            items.push({
              id: `req-rejected-${req.id}`,
              type: 'error',
              title: 'Yêu cầu bổ sung bị từ chối',
              message: `Yêu cầu "${req.title}" không được chấp thuận.${
                req.reviewerNote ? ` Lý do: ${req.reviewerNote}` : ''
              }`,
              time: req.reviewedAt || req.createdAt,
              link: '/employee/ho-so-ca-nhan/bo-sung-ly-lich',
            })
          } else if (req.rawStatus === 'PENDING') {
            items.push({
              id: `req-pending-${req.id}`,
              type: 'info',
              title: 'Đã gửi yêu cầu bổ sung',
              message: `Yêu cầu "${req.title}" đang chờ Phòng Nhân sự tiếp nhận xét duyệt.`,
              time: req.createdAt,
              link: '/employee/ho-so-ca-nhan/bo-sung-ly-lich',
            })
          }
        }

        // Sắp xếp thông báo mới nhất lên đầu
        items.sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0))
        setNotifications(items)
      } catch {
        // Im lặng nếu không tải được thông báo nền
      }
    }

    fetchNotifications()
    return () => {
      active = false
      controller.abort()
    }
  }, [user, token])

  // Lưu trạng thái đã đọc vào localStorage
  function markAllAsRead() {
    const allIds = notifications.map((n) => n.id)
    setReadIds(allIds)
    try {
      localStorage.setItem(`read_notifs_${user?.username || 'guest'}`, JSON.stringify(allIds))
    } catch {
      // Ignore localStorage error
    }
  }

  function handleNotificationClick(item) {
    if (!readIds.includes(item.id)) {
      const updated = [...readIds, item.id]
      setReadIds(updated)
      try {
        localStorage.setItem(`read_notifs_${user?.username || 'guest'}`, JSON.stringify(updated))
      } catch {
        // Ignore
      }
    }
    setIsOpen(false)
    if (item.link) {
      navigate(item.link)
    }
  }

  const unreadCount = notifications.filter((n) => !readIds.includes(n.id)).length

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        title="Thông báo hệ thống"
        aria-label="Thông báo"
        className="relative inline-flex items-center justify-center rounded-md p-1.5 text-slate-600 transition-colors hover:bg-white hover:text-brand"
      >
        <Bell className="h-4.5 w-4.5" strokeWidth={1.75} aria-hidden="true" />
        {unreadCount > 0 ? (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white shadow-xs animate-in zoom-in-75">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        ) : null}
      </button>

      {/* Popover Dropdown */}
      {isOpen ? (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-slate-200 bg-white shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-800">Thông báo</span>
              {unreadCount > 0 ? (
                <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                  {unreadCount} mới
                </span>
              ) : null}
            </div>
            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={markAllAsRead}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Đọc tất cả
              </button>
            ) : null}
          </div>

          {/* Notifications List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                Chưa có thông báo nào dành cho bạn.
              </div>
            ) : (
              notifications.map((item) => {
                const isRead = readIds.includes(item.id)
                return (
                  <div
                    key={item.id}
                    onClick={() => handleNotificationClick(item)}
                    className={`group flex cursor-pointer items-start gap-3 p-3.5 transition hover:bg-slate-50 ${
                      !isRead ? 'bg-blue-50/40' : ''
                    }`}
                  >
                    {/* Icon */}
                    <div className="mt-0.5 shrink-0">
                      {item.type === 'success' ? (
                        <div className="rounded-full bg-emerald-100 p-1 text-emerald-600">
                          <CheckCircle2 className="h-4 w-4" />
                        </div>
                      ) : item.type === 'error' ? (
                        <div className="rounded-full bg-rose-100 p-1 text-rose-600">
                          <XCircle className="h-4 w-4" />
                        </div>
                      ) : item.type === 'warning' ? (
                        <div className="rounded-full bg-amber-100 p-1 text-amber-600">
                          <AlertCircle className="h-4 w-4" />
                        </div>
                      ) : (
                        <div className="rounded-full bg-blue-100 p-1 text-blue-600">
                          <Info className="h-4 w-4" />
                        </div>
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <h4
                          className={`text-xs tracking-tight truncate ${
                            !isRead ? 'font-bold text-slate-900' : 'font-medium text-slate-700'
                          }`}
                        >
                          {item.title}
                        </h4>
                        {!isRead ? (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {item.message}
                      </p>
                      <span className="mt-1 block text-[10px] text-slate-400">
                        {formatTime(item.time)}
                      </span>
                    </div>
                  </div>
                )
              })
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-slate-100 bg-slate-50/50 p-2.5 text-center">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false)
                navigate('/employee/ho-so-ca-nhan/bo-sung-ly-lich')
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
            >
              <span>Xem lịch sử yêu cầu bổ sung</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
