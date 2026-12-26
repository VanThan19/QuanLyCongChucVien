import { useState, useMemo, useEffect } from 'react'
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Building2, Users, Award, FileText, Calendar,
  Sparkles, ChevronDown, BarChart3, Shield,
  Menu, X, LogOut, KeyRound, User, CheckCircle2,
  Briefcase, GraduationCap, Languages, FolderOpen,
  FileCheck, LayoutDashboard, FileEdit,
  Lock, UserCheck,
  ListChecks,
} from 'lucide-react'
import { useAuth } from '@/shared/auth/useAuth'
import { ROLES, resolveRoles } from '@/config/roles'
import { ORGANIZATION } from '@/shared/data/organization'
import NotificationBell from '@/shared/components/NotificationBell'
import ChangePasswordModal from '@/shared/components/ChangePasswordModal'

const getInitials = (fullName = '') => {
  if (!fullName) return 'CB'
  const parts = fullName.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase()
}

export default function AppMasterLayout() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false)
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false)

  // Danh sách vai trò user đang có
  const userRoles = useMemo(() => resolveRoles(user), [user])

  // Xác định vai trò đang hoạt động dựa trên URL
  const currentRole = useMemo(() => {
    const path = location.pathname
    if (path.startsWith('/admin')) return 'ADMIN'
    if (path.startsWith('/hr-manager')) return 'HR_MANAGER'
    if (path.startsWith('/board')) return 'BOARD'
    if (path.startsWith('/unit-manager')) return 'UNIT_MANAGER'
    if (path.startsWith('/hr-officer')) return 'HR_OFFICER'
    if (path.startsWith('/employee') || path.startsWith('/ho-so-ca-nhan')) return 'EMPLOYEE'
    return userRoles[0] || 'EMPLOYEE'
  }, [location.pathname, userRoles])

  // Đóng sidebar mobile khi đổi route
  useEffect(() => {
    setMobileSidebarOpen(false)
  }, [location.pathname])

  // Cấu hình menu động theo vai trò hiện tại
  const navigationItems = useMemo(() => {
    switch (currentRole) {
      case 'ADMIN':
        return [
          {
            label: 'Quản trị hệ thống',
            items: [
              { label: 'Tài khoản & Phân quyền', to: '/admin', icon: Users, hash: '#users' },
              { label: 'Cơ cấu 10 đơn vị', to: '/admin', icon: Building2, hash: '#units' },
              { label: 'Thống kê hệ thống', to: '/admin', icon: BarChart3, hash: '#stats' },
            ],
          },
        ]
      case 'HR_MANAGER':
        return [
          {
            label: 'Quản trị cấp cơ quan',
            items: [
              { label: 'Việc cần xử lý', to: '/hr-manager/viec-can-lam', icon: ListChecks },
              { label: 'Tổng quan & 10 đơn vị', to: '/hr-manager', icon: Building2, hash: '#overview' },
              { label: 'Danh bạ & Điều chuyển', to: '/hr-manager', icon: Users, hash: '#employees' },
              { label: 'Hội đồng Thi đua', to: '/hr-manager', icon: Award, hash: '#evaluations' },
              { label: 'Thẩm định bổ sung lý lịch', to: '/hr-manager', icon: FileText, hash: '#requests' },
              { label: 'Nhắc việc đến hạn', to: '/hr-manager/nhac-viec', icon: Calendar },
              { label: 'Nhập cán bộ từ Excel', to: '/hr-manager/nhap-excel', icon: FileText },
              { label: 'Soát mâu thuẫn hồ sơ', to: '/hr-manager/soat-ho-so', icon: FileCheck },
              { label: 'Bổ nhiệm, bổ nhiệm lại', to: '/hr-manager/bo-nhiem', icon: Award },
              { label: 'Hỏi đáp quy định', to: '/hr-manager/hoi-dap', icon: Sparkles },
            ],
          },
          {
            label: 'Nghiệp vụ nhân sự',
            items: [
              { label: 'Hồ sơ & Duyệt 2C', to: '/hr-manager/nghiep-vu', icon: FileCheck, hash: '#directory' },
              { label: 'Nâng bậc lương', to: '/hr-manager/nghiep-vu', icon: Calendar, hash: '#salary' },
              { label: 'Hợp đồng lao động', to: '/hr-manager/nghiep-vu', icon: Briefcase, hash: '#contracts' },
              { label: 'Khen thưởng - Kỷ luật', to: '/hr-manager/nghiep-vu', icon: Award, hash: '#discipline-rewards' },
              { label: 'Nhật ký lưu vết', to: '/hr-manager/nghiep-vu', icon: Shield, hash: '#audit-trail' },
            ],
          },
        ]
      case 'BOARD':
        return [
          {
            label: 'Ban Giám hiệu',
            items: [
              { label: 'Việc cần xử lý', to: '/board/viec-can-lam', icon: ListChecks },
              { label: 'Tổng quan & 10 đơn vị', to: '/board', icon: Building2, hash: '#overview' },
              { label: 'Danh bạ cán bộ', to: '/board', icon: Users, hash: '#employees' },
              { label: 'Phê duyệt đánh giá', to: '/board', icon: Award, hash: '#evaluations' },
              { label: 'Nhắc việc đến hạn', to: '/board/nhac-viec', icon: Calendar },
              { label: 'Hỏi đáp quy định', to: '/board/hoi-dap', icon: Sparkles },
            ],
          },
        ]
      case 'UNIT_MANAGER':
        return [
          {
            label: 'Quản lý cấp đơn vị',
            items: [
              { label: 'Việc cần xử lý', to: '/unit-manager/viec-can-lam', icon: ListChecks },
              { label: 'Danh sách cán bộ', to: '/unit-manager', icon: Users, hash: '#staff' },
              { label: 'Đánh giá thi đua', to: '/unit-manager', icon: Award, hash: '#evaluations' },
              { label: 'Xét duyệt bổ sung lý lịch', to: '/unit-manager', icon: FileText, hash: '#requests' },
              { label: 'Báo cáo & Tổng hợp AI', to: '/unit-manager', icon: Sparkles, hash: '#ai-report' },
              { label: 'Nhắc việc đến hạn', to: '/unit-manager/nhac-viec', icon: Calendar },
              { label: 'Hỏi đáp quy định', to: '/unit-manager/hoi-dap', icon: Sparkles },
            ],
          },
        ]
      case 'HR_OFFICER':
        return [
          {
            label: 'Nghiệp vụ nhân sự',
            items: [
              { label: 'Việc cần xử lý', to: '/hr-officer/viec-can-lam', icon: ListChecks },
              { label: 'Danh bạ cán bộ toàn cơ quan', to: '/hr-officer', icon: Users, hash: '#directory' },
              { label: 'Rà soát & thẩm định lý lịch', to: '/hr-officer', icon: FileCheck, hash: '#verification' },
              { label: 'Nâng bậc lương', to: '/hr-officer', icon: Calendar, hash: '#salary' },
              { label: 'Hợp đồng lao động', to: '/hr-officer', icon: FileText, hash: '#contracts' },
              { label: 'Khen thưởng - Kỷ luật', to: '/hr-officer', icon: Award, hash: '#discipline-rewards' },
              { label: 'Nhật ký lưu vết', to: '/hr-officer', icon: Shield, hash: '#audit-trail' },
              { label: 'Nhắc việc đến hạn', to: '/hr-officer/nhac-viec', icon: Calendar },
              { label: 'Nhập cán bộ từ Excel', to: '/hr-officer/nhap-excel', icon: FileText },
              { label: 'Soát mâu thuẫn hồ sơ', to: '/hr-officer/soat-ho-so', icon: FileCheck },
              { label: 'Bổ nhiệm, bổ nhiệm lại', to: '/hr-officer/bo-nhiem', icon: Award },
              { label: 'Hỏi đáp quy định', to: '/hr-officer/hoi-dap', icon: Sparkles },
            ],
          },
        ]
      case 'EMPLOYEE':
      default:
        return [
          {
            label: 'TỔNG QUAN',
            items: [
              { label: 'Tổng quan hồ sơ', to: '/employee/ho-so-ca-nhan', icon: LayoutDashboard },
              { label: 'Lý lịch chuẩn 2C-BNV', to: '/employee/ho-so-ca-nhan/ly-lich-vien-chuc', icon: FileText },
            ],
          },
          {
            label: 'HỒ SƠ CÁ NHÂN',
            items: [
              { label: 'Thông tin chung', to: '/employee/ho-so-ca-nhan/thong-tin', icon: User },
              { label: 'Quan hệ gia đình', to: '/employee/ho-so-ca-nhan/quan-he-gia-dinh', icon: Users },
              { label: 'Đào tạo & Bồi dưỡng', to: '/employee/ho-so-ca-nhan/qua-trinh-dao-tao', icon: GraduationCap },
              { label: 'Quá trình công tác', to: '/employee/ho-so-ca-nhan/qua-trinh-cong-tac', icon: Briefcase },
              { label: 'Ngoại ngữ', to: '/employee/ho-so-ca-nhan/ngoai-ngu', icon: Languages },
              { label: 'Chức vụ', to: '/employee/ho-so-ca-nhan/lich-su-chuc-vu', icon: Award },
              { label: 'Hồ sơ số hóa', to: '/employee/ho-so-ca-nhan/ho-so-so-hoa', icon: FolderOpen },
            ],
          },
          {
            label: 'NGHIỆP VỤ',
            items: [
              { label: 'Lương & Thi đua', to: '/employee/ho-so-ca-nhan/luong-thi-dua', icon: BarChart3 },
              { label: 'Lộ trình của tôi', to: '/employee/lo-trinh', icon: Calendar },
              { label: 'Yêu cầu bổ sung lý lịch', to: '/employee/ho-so-ca-nhan/bo-sung-ly-lich', icon: FileEdit },
              { label: 'Hỏi đáp quy định', to: '/employee/hoi-dap', icon: Sparkles },
            ],
          },
          {
            label: 'TÀI KHOẢN',
            items: [
              { label: 'Thông tin tài khoản', to: '/employee/tai-khoan', icon: UserCheck },
              { label: 'Đổi mật khẩu', action: 'change-password', icon: Lock },
            ],
          },
        ]
    }
  }, [currentRole])

  // Badge vai trò hiện tại
  const roleDisplay = useMemo(() => {
    switch (currentRole) {
      case 'ADMIN':
        return { label: 'QUẢN TRỊ HỆ THỐNG', badgeClass: 'bg-gray-100 text-gray-800 border-gray-300' }
      case 'HR_MANAGER':
        return { label: 'TRƯỞNG PHÒNG TCCB', badgeClass: 'bg-gray-100 text-gray-800 border-gray-300' }
      case 'BOARD':
        return { label: 'BAN GIÁM HIỆU', badgeClass: 'bg-gray-100 text-gray-800 border-gray-300' }
      case 'UNIT_MANAGER':
        return { label: 'TRƯỞNG ĐƠN VỊ', badgeClass: 'bg-gray-100 text-gray-800 border-gray-300' }
      case 'HR_OFFICER':
        return { label: 'CÁN BỘ NHÂN SỰ', badgeClass: 'bg-gray-100 text-gray-800 border-gray-300' }
      case 'EMPLOYEE':
      default:
        return { label: 'CÁN BỘ', badgeClass: 'bg-gray-100 text-gray-800 border-gray-300' }
    }
  }, [currentRole])

  // Breadcrumb hiện tại trên Topbar
  const activeBreadcrumb = useMemo(() => {
    for (const group of navigationItems) {
      for (const item of group.items) {
        if (!item.to) continue
        const isPathMatch = location.pathname === item.to
        const isMatch = isPathMatch && (
          (item.hash ? item.hash === location.hash : !location.hash) ||
          (!location.hash && (item.hash === '#staff' || item.hash === '#overview' || item.hash === '#users' || item.hash === '#directory'))
        )
        if (isMatch) {
          return { group: group.label, item: item.label }
        }
      }
    }
    return { group: roleDisplay.label, item: null }
  }, [navigationItems, location.pathname, location.hash, roleDisplay.label])

  function handleLogout() {
    logout()
    navigate('/dang-nhap', { replace: true })
  }

  function handleSwitchRole(roleCode) {
    setRoleDropdownOpen(false)
    const targetRole = ROLES.find((r) => r.code === roleCode)
    if (targetRole) {
      navigate(targetRole.path)
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex font-sans text-slate-800 antialiased">
      {/* =========================================================================
          1. SIDEBAR BÊN TRÁI (NAVY BLUE CÔNG VỤ ĐẬM - TOÀN CHIỀU CAO)
         ========================================================================= */}
      {/* BACKDROP CHO MOBILE SIDEBAR */}
      {mobileSidebarOpen && (
        <div
          onClick={() => setMobileSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/60 lg:hidden"
        />
      )}

      {/* SIDEBAR ASIDE */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 lg:sticky lg:top-0 lg:h-screen flex flex-col bg-white border-r border-gray-200 text-gray-700 transition-all duration-200 shrink-0 ${
          sidebarCollapsed ? 'w-16' : 'w-60'
        } ${
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Header Sidebar: Tên hệ thống gọn */}
        <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between shrink-0">
          <Link to="/" className="min-w-0 flex-1">
            {sidebarCollapsed ? (
              <div className="text-center text-xs font-bold text-gray-900">CB</div>
            ) : (
              <div>
                <div className="text-sm font-semibold text-gray-900 uppercase tracking-tight truncate">
                  Quản lý hồ sơ
                </div>
                <div className="text-xs text-gray-500 mt-0.5 truncate">
                  Công chức, viên chức
                </div>
              </div>
            )}
          </Link>

          <button
            onClick={() => setMobileSidebarOpen(false)}
            className="lg:hidden text-gray-500 hover:text-gray-800 p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Menu Điều Hướng (Navigation Items) */}
        <nav className="flex-1 py-2 overflow-y-auto space-y-3">
          {navigationItems.map((group, gIdx) => (
            <div key={gIdx}>
              {!sidebarCollapsed && (
                <div className="px-4 py-1 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  {group.label}
                </div>
              )}
              <div>
                {group.items.map((item, iIdx) => {
                  const Icon = item.icon

                  if (item.action === 'change-password') {
                    return (
                      <button
                        key={iIdx}
                        type="button"
                        onClick={() => setIsPasswordModalOpen(true)}
                        title={sidebarCollapsed ? item.label : undefined}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-[13px] text-gray-700 hover:bg-gray-50 border-l-2 border-transparent transition-colors"
                      >
                        <Icon className="w-4 h-4 shrink-0 text-gray-400" />
                        {!sidebarCollapsed && (
                          <span className="truncate flex-1 text-left">{item.label}</span>
                        )}
                      </button>
                    )
                  }

                  const isPathMatch = item.to ? location.pathname === item.to : false
                  const isActive = isPathMatch && (
                    (item.hash ? item.hash === location.hash : !location.hash) ||
                    (!location.hash && (item.hash === '#staff' || item.hash === '#overview' || item.hash === '#users' || item.hash === '#directory'))
                  )

                  return (
                    <Link
                      key={iIdx}
                      to={item.to + (item.hash || '')}
                      title={sidebarCollapsed ? item.label : undefined}
                      className={`flex items-center gap-2.5 px-4 py-2 text-[13px] border-l-2 transition-colors ${
                        isActive
                          ? 'font-semibold text-blue-700 border-blue-700 bg-gray-100/80'
                          : 'font-normal text-gray-700 hover:bg-gray-50 border-transparent'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-blue-700' : 'text-gray-400'
                        }`}
                      />
                      {!sidebarCollapsed && (
                        <span className="truncate flex-1">{item.label}</span>
                      )}
                      {!sidebarCollapsed && item.badge && (
                        <span className="px-1 py-0 text-xs font-semibold bg-gray-100 text-gray-600 border border-gray-200">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer Sidebar: Chuyển Vai Trò Nhanh */}
        {userRoles.length > 1 && !sidebarCollapsed && (
          <div className="px-4 py-2.5 border-t border-gray-200 shrink-0">
            <div className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1">
              Vai trò làm việc:
            </div>
            <div className="relative">
              <button
                type="button"
                onClick={() => setRoleDropdownOpen(!roleDropdownOpen)}
                className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md bg-white hover:bg-gray-50 text-xs font-medium text-gray-800 transition border border-gray-300"
              >
                <span className="truncate">{roleDisplay.label}</span>
                <ChevronDown className="w-3.5 h-3.5 shrink-0 text-gray-500" />
              </button>

              {roleDropdownOpen && (
                <div className="absolute bottom-full left-0 right-0 mb-1 rounded-md bg-white border border-gray-200 shadow-sm overflow-hidden py-1 z-50">
                  {userRoles.map((code) => {
                    const roleConfig = ROLES.find((r) => r.code === code)
                    const isCurrent = code === currentRole
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => handleSwitchRole(code)}
                        className={`w-full text-left px-3 py-1.5 text-xs flex items-center justify-between transition border-l-2 ${
                          isCurrent
                            ? 'text-blue-700 font-semibold border-blue-700 bg-gray-100/80'
                            : 'text-gray-700 hover:bg-gray-50 border-transparent'
                        }`}
                      >
                        <span>{roleConfig?.title || code}</span>
                        {isCurrent && <CheckCircle2 className="w-3.5 h-3.5 text-blue-700" />}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Thông tin hệ thống chân sidebar */}
        <div className="px-4 py-3 border-t border-gray-200 text-xs text-gray-400 leading-snug shrink-0">
          {sidebarCollapsed ? (
            <div className="text-center text-xs font-mono">v1.0</div>
          ) : (
            <div className="space-y-0.5">
              <div className="truncate text-gray-500">
                Đơn vị: {user?.unitName || ORGANIZATION.name}
              </div>
              <div>Phiên bản 1.0</div>
            </div>
          )}
        </div>
      </aside>

      {/* =========================================================================
          2. CỘT NỘI DUNG BÊN PHẢI (HEADER TRÊN + WORKSPACE DƯỚI)
         ========================================================================= */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* TOPBAR CÔNG VỤ */}
        <header className="no-print sticky top-0 z-30 h-14 bg-white border-b border-slate-300/80 flex items-center justify-between px-4 sm:px-5">
          {/* Bên trái: Toggle Sidebar + Breadcrumb + Kỳ công tác */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
              className="p-1.5 text-slate-600 hover:text-slate-900 rounded-md hover:bg-slate-100 lg:hidden transition"
            >
              <Menu className="w-4 h-4" />
            </button>

            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="hidden lg:flex p-1.5 text-slate-500 hover:text-slate-800 rounded-md hover:bg-slate-100 transition"
              title={sidebarCollapsed ? 'Mở rộng sidebar' : 'Thu gọn sidebar'}
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-500 border-l border-slate-200 pl-3 min-w-0">
              <span className="font-bold uppercase text-[#1e40af] tracking-wide truncate">{ORGANIZATION.systemName}</span>
              <span className="hidden 2xl:inline text-slate-300">/</span>
              <span className="hidden 2xl:inline font-medium text-slate-600 truncate">{activeBreadcrumb.group}</span>
              {activeBreadcrumb.item && (
                <>
                  <span className="text-slate-300">/</span>
                  <span className="font-semibold text-slate-900 truncate">{activeBreadcrumb.item}</span>
                </>
              )}
            </div>

            <span className="hidden xl:inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700 border border-slate-200 ml-2 shrink-0">
              Kỳ công tác: Năm {new Date().getFullYear()}
            </span>
          </div>

          {/* Bên phải: Chuông thông báo + Badge Vai trò + Avatar + User Menu */}
          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <span
              className={`hidden sm:inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold tracking-wide border ${roleDisplay.badgeClass}`}
            >
              {roleDisplay.label}
            </span>

            <NotificationBell />

            <div className="h-5 w-px bg-slate-200 hidden sm:block" />

            <div className="flex items-center gap-2.5">
              <div className="h-7 w-7 rounded-md bg-[#1e40af] text-white flex items-center justify-center font-bold text-xs">
                {getInitials(user?.fullName || user?.username)}
              </div>

              <div className="hidden md:block text-left">
                <div className="text-[13px] font-semibold text-slate-800 leading-tight max-w-[160px] truncate">
                  {user?.fullName || user?.username || 'Cán bộ'}
                </div>
                <div className="text-xs text-slate-400">@{user?.username}</div>
              </div>

              <div className="flex items-center gap-0.5 ml-0.5">
                <button
                  onClick={() => setIsPasswordModalOpen(true)}
                  title="Đổi mật khẩu"
                  className="p-1.5 text-slate-500 hover:text-[#1e40af] hover:bg-slate-100 rounded-md transition"
                >
                  <KeyRound className="w-4 h-4" />
                </button>

                <button
                  onClick={handleLogout}
                  title="Đăng xuất khỏi hệ thống"
                  className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-md transition"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* VÙNG NỘI DUNG CHÍNH (MAIN WORKSPACE) */}
        <main className="flex-1 flex flex-col justify-between">
          <div className="flex-1">
            <Outlet />
          </div>

          {/* FOOTER CÔNG VỤ */}
          <footer className="no-print mt-8 border-t border-slate-200 bg-white py-4 px-6 text-center text-xs text-slate-500 leading-relaxed">
            <div className="font-semibold text-slate-700">
              HỆ THỐNG QUẢN LÝ HỒ SƠ CÔNG CHỨC, VIÊN CHỨC
            </div>
          </footer>
        </main>
      </div>

      {/* Modal Đổi Mật Khẩu */}
      <ChangePasswordModal
        isOpen={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
      />
    </div>
  )
}

