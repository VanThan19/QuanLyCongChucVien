import { useState, useMemo, useEffect } from 'react'
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Shield, Building2, Users, Award, FileText, Calendar,
  ArrowRightLeft, Clock, Sparkles, ChevronRight, ChevronDown,
  Menu, X, LogOut, KeyRound, Bell, Home, User, CheckCircle2,
  AlertTriangle, BookOpen, Layers, Briefcase, GraduationCap,
  ExternalLink, Search, FileCheck
} from 'lucide-react'
import { useAuth } from '@/shared/auth/useAuth'
import { ROLES, resolveRoles } from '@/config/roles'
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
            label: 'Quản Trị Hệ Thống',
            items: [
              { label: 'Tài khoản & Phân quyền', to: '/admin', icon: Users, hash: '#users', badge: 'RBAC' },
              { label: 'Cơ cấu 10 Đơn vị', to: '/admin', icon: Building2, hash: '#units' },
            ],
          },
        ]
      case 'HR_MANAGER':
        return [
          {
            label: 'Quản Trị Cấp Trường',
            items: [
              { label: 'Tổng quan & 10 Đơn vị', to: '/hr-manager', icon: Building2, hash: '#overview' },
              { label: 'Danh bạ & Điều chuyển', to: '/hr-manager', icon: Users, hash: '#employees' },
              { label: 'Hội đồng Thi đua (NĐ 90)', to: '/hr-manager', icon: Award, hash: '#evaluations' },
              { label: 'Thẩm định Bổ sung Lý lịch', to: '/hr-manager', icon: FileText, hash: '#requests' },
            ],
          },
        ]
      case 'UNIT_MANAGER':
        return [
          {
            label: 'Quản Lý Cấp Đơn Vị',
            items: [
              { label: 'Danh sách Cán bộ', to: '/unit-manager', icon: Users, hash: '#staff' },
              { label: 'Đánh giá Thi đua (NĐ 90)', to: '/unit-manager', icon: Award, hash: '#evaluations' },
              { label: 'Xét duyệt Bổ sung Lý lịch', to: '/unit-manager', icon: FileText, hash: '#requests' },
              { label: 'Trợ lý AI & Báo Cáo', to: '/unit-manager', icon: Sparkles, hash: '#ai-report' },
            ],
          },
        ]
      case 'HR_OFFICER':
        return [
          {
            label: 'Nghiệp Vụ Nhân Sự',
            items: [
              { label: 'Danh bạ Cán bộ Toàn trường', to: '/hr-officer', icon: Users, hash: '#directory' },
              { label: 'Rà soát & Thẩm định Lý lịch', to: '/hr-officer', icon: FileCheck, hash: '#verification' },
              { label: 'Theo dõi Diễn biến Lương', to: '/hr-officer', icon: Calendar, hash: '#salary' },
            ],
          },
        ]
      case 'EMPLOYEE':
      default:
        return [
          {
            label: 'Hồ Sơ Viên Chức',
            items: [
              { label: 'Lý lịch chuẩn 2C-BNV', to: '/employee/ho-so-ca-nhan/ly-lich-vien-chuc', icon: FileText },
              { label: 'Thông tin chung', to: '/employee/ho-so-ca-nhan/thong-tin', icon: User },
              { label: 'Quá trình công tác', to: '/employee/ho-so-ca-nhan/qua-trinh-cong-tac', icon: Briefcase },
              { label: 'Đào tạo & Bồi dưỡng', to: '/employee/ho-so-ca-nhan/qua-trinh-dao-tao', icon: GraduationCap },
              { label: 'Quan hệ gia đình', to: '/employee/ho-so-ca-nhan/quan-he-gia-dinh', icon: Users },
              { label: 'Đề nghị Bổ sung Lý lịch', to: '/employee/ho-so-ca-nhan/bo-sung-ly-lich', icon: Sparkles },
            ],
          },
        ]
    }
  }, [currentRole])

  // Badge vai trò hiện tại
  const roleDisplay = useMemo(() => {
    switch (currentRole) {
      case 'ADMIN':
        return { label: 'QUẢN TRỊ HỆ THỐNG', badgeClass: 'bg-purple-100 text-purple-800 border-purple-200' }
      case 'HR_MANAGER':
        return { label: 'TRƯỞNG PHÒNG TCCB', badgeClass: 'bg-blue-100 text-blue-800 border-blue-200' }
      case 'UNIT_MANAGER':
        return { label: 'TRƯỞNG ĐƠN VỊ', badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200' }
      case 'HR_OFFICER':
        return { label: 'CÁN BỘ NHÂN SỰ', badgeClass: 'bg-teal-100 text-teal-800 border-teal-200' }
      case 'EMPLOYEE':
      default:
        return { label: 'CÁN BỘ VIÊN CHỨC', badgeClass: 'bg-slate-100 text-slate-800 border-slate-200' }
    }
  }, [currentRole])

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
          className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* SIDEBAR ASIDE */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 lg:sticky lg:top-0 lg:h-screen flex flex-col bg-gradient-to-b from-[#0a2347] via-[#0f3469] to-[#144282] text-white transition-all duration-300 shadow-2xl shrink-0 ${
          sidebarCollapsed ? 'w-20' : 'w-64'
        } ${
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Header Sidebar: Logo & Tiêu đề hệ thống */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-white/10 bg-[#081d3b] shrink-0">
          <Link to="/" className="flex items-center gap-3 overflow-hidden">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-amber-400 to-amber-500 text-slate-900 flex items-center justify-center font-black text-sm shrink-0 shadow-md">
              🏛️
            </div>
            {!sidebarCollapsed && (
              <div className="leading-tight overflow-hidden">
                <div className="text-xs font-black tracking-wider text-amber-300 uppercase truncate">
                  Quản Lý Cán Bộ
                </div>
                <div className="text-[10px] text-blue-200 tracking-tight truncate">
                  Công Chức – Viên Chức
                </div>
              </div>
            )}
          </Link>

          <button
            onClick={() => setMobileSidebarOpen(false)}
            className="lg:hidden text-white/80 hover:text-white p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Menu Điều Hướng (Navigation Items) */}
        <div className="flex-1 py-4 px-3 overflow-y-auto space-y-6">
          {navigationItems.map((group, gIdx) => (
            <div key={gIdx} className="space-y-1">
              {!sidebarCollapsed && (
                <div className="px-3 text-[10px] font-bold uppercase tracking-wider text-blue-300/70 mb-2">
                  {group.label}
                </div>
              )}
              <div className="space-y-1">
                {group.items.map((item, iIdx) => {
                  const Icon = item.icon
                  const isPathMatch = location.pathname === item.to
                  const isActive = isPathMatch && (
                    item.hash === location.hash ||
                    (!location.hash && (item.hash === '#staff' || item.hash === '#overview' || item.hash === '#users' || item.hash === '#directory' || !item.hash))
                  )

                  return (
                    <Link
                      key={iIdx}
                      to={item.to + (item.hash || '')}
                      title={sidebarCollapsed ? item.label : undefined}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all group ${
                        isActive
                          ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                          : 'text-blue-100/90 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 transition-transform group-hover:scale-110 ${
                          isActive ? 'text-amber-300' : 'text-blue-200'
                        }`}
                      />
                      {!sidebarCollapsed && (
                        <span className="truncate flex-1">{item.label}</span>
                      )}
                      {!sidebarCollapsed && item.badge && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-400 text-slate-900">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  )
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Footer Sidebar: Chuyển Vai Trò Nhanh */}
        {userRoles.length > 1 && !sidebarCollapsed && (
          <div className="p-3 border-t border-white/10 bg-[#081d3b]/60 shrink-0">
            <div className="text-[10px] font-bold uppercase tracking-wider text-blue-300/80 mb-1.5 px-1">
              Chuyển vai trò làm việc:
            </div>
            <div className="relative">
              <button
                type="button"
                onClick={() => setRoleDropdownOpen(!roleDropdownOpen)}
                className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition border border-white/10"
              >
                <span className="truncate">{roleDisplay.label}</span>
                <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-70" />
              </button>

              {roleDropdownOpen && (
                <div className="absolute bottom-full left-0 right-0 mb-2 rounded-xl bg-slate-900 border border-slate-700 shadow-xl overflow-hidden py-1 z-50 animate-in fade-in slide-in-from-bottom-2">
                  {userRoles.map((code) => {
                    const roleConfig = ROLES.find((r) => r.code === code)
                    const isCurrent = code === currentRole
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => handleSwitchRole(code)}
                        className={`w-full text-left px-3 py-2 text-xs font-medium flex items-center justify-between transition ${
                          isCurrent
                            ? 'bg-blue-600 text-white font-bold'
                            : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                        }`}
                      >
                        <span>{roleConfig?.title || code}</span>
                        {isCurrent && <CheckCircle2 className="w-3.5 h-3.5 text-amber-300" />}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tiêu ngữ chân sidebar */}
        {!sidebarCollapsed && (
          <div className="px-4 py-3 border-t border-white/5 text-[10px] text-blue-200/50 text-center leading-normal shrink-0">
            Chuẩn Nghị định 90/2020/NĐ-CP
          </div>
        )}
      </aside>

      {/* =========================================================================
          2. CỘT NỘI DUNG BÊN PHẢI (HEADER TRÊN + WORKSPACE DƯỚI)
         ========================================================================= */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* TOPBAR CÔNG VỤ */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200/90 shadow-[0_1px_3px_rgba(15,23,42,0.03)] flex items-center justify-between px-4 sm:px-6">
          {/* Bên trái: Toggle Mobile Sidebar + Nút thu gọn Sidebar Desktop */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
              className="p-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 lg:hidden transition"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="hidden lg:flex p-2 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition"
              title={sidebarCollapsed ? 'Mở rộng sidebar' : 'Thu gọn sidebar'}
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-slate-600 border-l border-slate-200 pl-3">
              <span className="text-slate-400">Cổng Quản Trị:</span>
              <span className="font-bold text-[#154c9c]">Trường Đại Học Cần Thơ</span>
            </div>
          </div>

          {/* Bên phải: Chuông thông báo + Badge Vai trò + Avatar + User Menu */}
          <div className="flex items-center gap-3">
            <span
              className={`hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold tracking-wide border shadow-2xs ${roleDisplay.badgeClass}`}
            >
              {roleDisplay.label}
            </span>

            <NotificationBell />

            <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200">
              <div className="h-9 w-9 rounded-full bg-gradient-to-tr from-[#1e5cb5] to-[#123f84] text-white flex items-center justify-center font-bold text-xs shadow-xs">
                {getInitials(user?.fullName || user?.username)}
              </div>

              <div className="hidden md:block text-left">
                <div className="text-xs font-bold text-slate-800 leading-tight max-w-[160px] truncate">
                  {user?.fullName || user?.username || 'Cán bộ'}
                </div>
                <div className="text-[11px] text-slate-400">@{user?.username}</div>
              </div>

              <button
                onClick={() => setIsPasswordModalOpen(true)}
                title="Đổi mật khẩu"
                className="p-2 text-slate-500 hover:text-[#154c9c] hover:bg-blue-50 rounded-lg transition"
              >
                <KeyRound className="w-4 h-4" />
              </button>

              <button
                onClick={handleLogout}
                title="Đăng xuất khỏi hệ thống"
                className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        {/* VÙNG NỘI DUNG CHÍNH (MAIN WORKSPACE) */}
        <main className="flex-1 flex flex-col justify-between">
          <div className="flex-1">
            <Outlet />
          </div>

          {/* FOOTER CÔNG VỤ */}
          <footer className="mt-8 border-t border-slate-200 bg-white py-4 px-6 text-center text-xs text-slate-500 leading-relaxed">
            <div className="font-semibold text-slate-700">
              HỆ THỐNG QUẢN LÝ HỒ SƠ CÔNG CHỨC – VIÊN CHỨC NHÀ NƯỚC
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Phát triển theo biểu mẫu Sơ yếu lý lịch 2C-BNV/2008 & Quy chuẩn đánh giá thi đua Nghị định 90/2020/NĐ-CP.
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

