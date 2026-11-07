import { useState, useEffect, useMemo, useCallback } from 'react'
import { useLocation } from 'react-router-dom'
import {
  Shield, Users, Building2, UserPlus, KeyRound, Lock, Unlock,
  Search, Filter, Edit3, Plus, RefreshCw, CheckCircle2, AlertCircle,
  Download, Mail, Phone, Calendar, Check, X, ShieldAlert, Sparkles, Layers
} from 'lucide-react'
import { useAuth } from '@/shared/auth/useAuth'
import PageHeader from '@/shared/components/PageHeader'
import UserModal from '../components/UserModal'
import ResetPasswordModal from '../components/ResetPasswordModal'
import UnitModal from '../components/UnitModal'
import {
  fetchAdminDashboardStats,
  fetchUsers,
  fetchAdminUnits,
  toggleUserStatus,
} from '../api/adminApi'

const getInitials = (fullName = '') => {
  if (!fullName) return 'AD'
  const parts = fullName.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase()
}

// Badge màu cho từng vai trò
const getRoleBadge = (code) => {
  switch (code) {
    case 'ADMIN':
      return 'bg-purple-50 text-purple-700 border-purple-200'
    case 'HR_MANAGER':
      return 'bg-blue-50 text-blue-700 border-blue-200'
    case 'UNIT_MANAGER':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200'
    case 'HR_OFFICER':
      return 'bg-teal-50 text-teal-700 border-teal-200'
    case 'EMPLOYEE':
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200'
  }
}

export default function AdminHome() {
  const { token, user } = useAuth()
  const location = useLocation()

  // Tabs: USERS, UNITS
  const [activeTab, setActiveTab] = useState('USERS')

  useEffect(() => {
    const hash = location.hash
    if (hash === '#units') setActiveTab('UNITS')
    else if (hash === '#users' || !hash) setActiveTab('USERS')
  }, [location.hash])

  // Toast
  const [toastMessage, setToastMessage] = useState(null)
  const showToast = useCallback((message, type = 'success') => {
    setToastMessage({ message, type })
    setTimeout(() => setToastMessage(null), 3500)
  }, [])

  // ================= 1. DASHBOARD STATS =================
  const [stats, setStats] = useState(null)
  const [loadingStats, setLoadingStats] = useState(true)

  const loadStats = useCallback(async () => {
    try {
      setLoadingStats(true)
      const data = await fetchAdminDashboardStats(token)
      setStats(data)
    } catch (err) {
      console.error('Lỗi tải stats admin:', err)
      showToast('Không thể tải thống kê hạ tầng', 'error')
    } finally {
      setLoadingStats(false)
    }
  }, [token, showToast])

  useEffect(() => {
    loadStats()
  }, [loadStats])

  // ================= 2. USERS MANAGEMENT =================
  const [users, setUsers] = useState([])
  const [loadingUsers, setLoadingUsers] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [selectedUnitFilter, setSelectedUnitFilter] = useState('')
  const [selectedRoleFilter, setSelectedRoleFilter] = useState('')

  // Modals User
  const [userModalOpen, setUserModalOpen] = useState(false)
  const [selectedUser, setSelectedUser] = useState(null)
  const [resetModalOpen, setResetModalOpen] = useState(false)
  const [resetTargetUser, setResetTargetUser] = useState(null)

  // ================= 3. UNITS MANAGEMENT =================
  const [units, setUnits] = useState([])
  const [loadingUnits, setLoadingUnits] = useState(false)
  const [unitModalOpen, setUnitModalOpen] = useState(false)
  const [selectedUnit, setSelectedUnit] = useState(null)

  const loadUnits = useCallback(async () => {
    try {
      setLoadingUnits(true)
      const data = await fetchAdminUnits(token)
      setUnits(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Lỗi tải danh mục đơn vị:', err)
      showToast('Không thể tải danh sách đơn vị', 'error')
    } finally {
      setLoadingUnits(false)
    }
  }, [token, showToast])

  const loadUsers = useCallback(async () => {
    try {
      setLoadingUsers(true)
      const data = await fetchUsers(
        {
          keyword,
          unitId: selectedUnitFilter,
          roleCode: selectedRoleFilter,
        },
        token
      )
      setUsers(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Lỗi tải danh sách người dùng:', err)
      showToast('Không thể tải danh sách tài khoản', 'error')
    } finally {
      setLoadingUsers(false)
    }
  }, [keyword, selectedUnitFilter, selectedRoleFilter, token, showToast])

  useEffect(() => {
    loadUnits()
  }, [loadUnits])

  useEffect(() => {
    if (activeTab === 'USERS') {
      loadUsers()
    }
  }, [activeTab, loadUsers])

  // Khóa / Mở khóa tài khoản
  const handleToggleStatus = async (targetUser) => {
    const action = targetUser.active ? 'khóa' : 'mở khóa'
    if (!window.confirm(`Bạn có chắc chắn muốn ${action} tài khoản "${targetUser.username}"?`)) {
      return
    }
    try {
      await toggleUserStatus(targetUser.userId, token)
      showToast(`Đã ${action} tài khoản thành công!`)
      loadUsers()
      loadStats()
    } catch (err) {
      showToast(err?.message || `Không thể ${action} tài khoản`, 'error')
    }
  }

  // Xuất file Excel người dùng
  const handleExportUsersExcel = () => {
    if (!users.length) {
      showToast('Không có dữ liệu tài khoản để xuất', 'error')
      return
    }
    const headers = ['STT', 'Tên Đăng Nhập', 'Họ và Tên', 'Đơn Vị', 'Email', 'Số Điện Thoại', 'Các Vai Trò', 'Trạng Thái']
    const rows = users.map((u, idx) => [
      idx + 1,
      u.username,
      `"${u.fullName}"`,
      `"${u.unitName || 'Chưa gán'}"`,
      u.email || '',
      u.phone || '',
      `"${(u.roleCodes || []).join(', ')}"`,
      u.active ? 'Đang hoạt động' : 'Đã khóa'
    ])
    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `Danh_Sach_Tai_Khoan_Admin_${new Date().getFullYear()}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    showToast('Đã xuất danh sách tài khoản (Excel) thành công!')
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-16 font-sans text-slate-800 antialiased">
      {/* 1. TOP SYSTEM NAVBAR WITH BREADCRUMB & LOGOUT */}
      <PageHeader
        items={[
          { label: 'Trang chủ', to: '/', icon: 'home' },
          { label: 'Quản trị hệ thống', icon: 'profile', current: true },
        ]}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-16 right-5 z-50 flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-lg animate-in slide-in-from-top-3 duration-200">
          {toastMessage.type === 'error' ? (
            <AlertCircle className="h-5 w-5 text-rose-500" />
          ) : (
            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
          )}
          <span className="text-sm font-medium text-slate-700">{toastMessage.message}</span>
        </div>
      )}

      {/* Main Container */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 space-y-6">

        {/* ==================== 2. KHỐI THÔNG TIN QUẢN TRỊ VIÊN & HỆ THỐNG ==================== */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Card Quản Trị Hệ Thống (2 Cột) */}
          <div className="lg:col-span-2 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-purple-50 px-2.5 py-1 text-xs font-semibold text-purple-700 border border-purple-100">
                  <Shield className="h-3.5 w-3.5" />
                  <span>Quản Trị Hệ Thống (System Admin)</span>
                </span>
                <span className="text-xs text-slate-400">•</span>
                <span className="text-xs font-medium text-emerald-600 flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Toàn Quyền Cấp Cao (Root/SuperAdmin)
                </span>
              </div>

              <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900">
                Trung Tâm Điều Hành & Cấu Hình Hệ Thống
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-slate-500 leading-relaxed">
                Quản lý tài khoản người dùng, phân quyền RBAC đa cấp bậc, danh mục 10 đơn vị khoa/phòng và kiểm soát bảo mật hạ tầng toàn trường.
              </p>
            </div>

            {/* Nút hành động nhanh */}
            <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => {
                  setSelectedUser(null)
                  setUserModalOpen(true)
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-blue-700 transition"
              >
                <UserPlus className="h-4 w-4" />
                <span>Thêm Tài Khoản Mới</span>
              </button>

              <button
                onClick={() => {
                  setSelectedUnit(null)
                  setUnitModalOpen(true)
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                <Building2 className="h-4 w-4 text-indigo-600" />
                <span>Thêm Đơn Vị Mới</span>
              </button>

              <button
                onClick={handleExportUsersExcel}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                <Download className="h-4 w-4 text-emerald-600" />
                <span>Xuất Excel Tài Khoản</span>
              </button>
            </div>
          </div>

          {/* Card Thông Tin Admin (1 Cột) */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Quản Trị Viên</span>
                <span className="inline-flex items-center gap-1 rounded bg-purple-50 px-2 py-0.5 text-[10px] font-bold text-purple-700 border border-purple-200">
                  <Shield className="h-3 w-3" /> SUPER_ADMIN
                </span>
              </div>

              <div className="flex items-center gap-3.5 mt-4">
                <div className="h-12 w-12 rounded-xl bg-gradient-to-tr from-purple-700 to-indigo-800 flex items-center justify-center font-bold text-base text-white shadow-xs">
                  {getInitials(user?.fullName || 'Quản Trị Viên')}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base leading-snug">
                    {user?.fullName || 'Quản Trị Viên Hệ Thống'}
                  </h3>
                  <p className="text-xs text-purple-700 font-semibold mt-0.5">Tài khoản: {user?.username || 'admin'}</p>
                </div>
              </div>

              <div className="mt-4 space-y-2 text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100">
                <div className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{user?.email || 'admin@ctu.edu.vn'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span>{user?.phone || '0292.3832.663 (Trung tâm CNTT)'}</span>
                </div>
              </div>
            </div>

            <p className="mt-3 text-[11px] text-slate-400 italic">
              * Quản lý phân quyền, cấu hình danh mục và đảm bảo tính liên tục của hệ thống.
            </p>
          </div>
        </div>

        {/* ==================== 3. 4 THẺ METRICS HẠ TẦNG ==================== */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Stat 1: Tổng người dùng */}
          <div className="flex items-center gap-3.5 p-4 rounded-xl bg-white border border-slate-200/90 shadow-xs">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-700 border border-blue-100">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Tài Khoản Người Dùng</p>
              <p className="text-xl font-bold text-slate-900">
                {stats?.totalUsers || users.length}{' '}
                <span className="text-xs font-normal text-slate-400">tài khoản</span>
              </p>
            </div>
          </div>

          {/* Stat 2: Tài khoản hoạt động */}
          <div className="flex items-center gap-3.5 p-4 rounded-xl bg-white border border-slate-200/90 shadow-xs">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Đang Hoạt Động</p>
              <p className="text-xl font-bold text-slate-900">
                {stats?.activeUsers || users.filter(u => u.active).length}{' '}
                <span className="text-xs font-normal text-slate-400">({stats?.lockedUsers || 0} bị khóa)</span>
              </p>
            </div>
          </div>

          {/* Stat 3: Đơn vị phòng ban */}
          <div className="flex items-center gap-3.5 p-4 rounded-xl bg-white border border-slate-200/90 shadow-xs">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-100">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Đơn Vị Phòng Ban</p>
              <p className="text-xl font-bold text-slate-900">
                {stats?.totalUnits || units.length}{' '}
                <span className="text-xs font-normal text-slate-400">khoa/phòng</span>
              </p>
            </div>
          </div>

          {/* Stat 4: Tổng hồ sơ cán bộ */}
          <div className="flex items-center gap-3.5 p-4 rounded-xl bg-white border border-slate-200/90 shadow-xs">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-purple-50 text-purple-700 border border-purple-100">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Hồ Sơ Cán Bộ CSDL</p>
              <p className="text-xl font-bold text-slate-900">
                {stats?.totalEmployees || 1001}{' '}
                <span className="text-xs font-normal text-slate-400">hồ sơ điện tử</span>
              </p>
            </div>
          </div>
        </div>

        {/* ==================== 4. NAVIGATION TABS ==================== */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-1">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              onClick={() => setActiveTab('USERS')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl transition ${
                activeTab === 'USERS'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Users className="h-4 w-4" />
              <span>Tài Khoản & Phân Quyền ({users.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('UNITS')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl transition ${
                activeTab === 'UNITS'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Building2 className="h-4 w-4" />
              <span>Cơ Cấu 10 Đơn Vị ({units.length})</span>
            </button>
          </div>
        </div>

        {/* =========================================================================
            TAB 1: QUẢN LÝ TÀI KHOẢN VÀ PHÂN QUYỀN
           ========================================================================= */}
        {activeTab === 'USERS' && (
          <div className="space-y-4">
            {/* Bộ lọc và Tìm kiếm */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                {/* Lọc đơn vị */}
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-slate-400" />
                  <select
                    value={selectedUnitFilter}
                    onChange={(e) => setSelectedUnitFilter(e.target.value)}
                    className="px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none"
                  >
                    <option value="">-- Tất cả đơn vị --</option>
                    {units.map((u) => (
                      <option key={u.unitId} value={String(u.unitId)}>
                        {u.unitName}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Lọc vai trò */}
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-slate-400" />
                  <select
                    value={selectedRoleFilter}
                    onChange={(e) => setSelectedRoleFilter(e.target.value)}
                    className="px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none"
                  >
                    <option value="">-- Tất cả vai trò --</option>
                    <option value="ADMIN">Quản trị hệ thống (ADMIN)</option>
                    <option value="HR_MANAGER">Trưởng phòng TCCB (HR_MANAGER)</option>
                    <option value="UNIT_MANAGER">Trưởng đơn vị (UNIT_MANAGER)</option>
                    <option value="HR_OFFICER">Chuyên viên nhân sự (HR_OFFICER)</option>
                    <option value="EMPLOYEE">Cán bộ, viên chức (EMPLOYEE)</option>
                  </select>
                </div>

                {/* Tìm kiếm */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    setKeyword(searchInput)
                  }}
                  className="flex items-center gap-2"
                >
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                    <input
                      type="text"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      placeholder="Tìm username, họ tên, email..."
                      className="w-56 pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition"
                  >
                    Tìm
                  </button>
                </form>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-xs text-slate-500 font-medium">
                  Tổng số: <span className="font-bold text-slate-800">{users.length}</span> tài khoản
                </div>
                <button
                  onClick={() => {
                    setSelectedUser(null)
                    setUserModalOpen(true)
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm Mới</span>
                </button>
              </div>
            </div>

            {/* Bảng người dùng */}
            <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
              {loadingUsers ? (
                <div className="py-20 text-center text-slate-400 flex flex-col items-center justify-center gap-3">
                  <RefreshCw className="w-7 h-7 animate-spin text-blue-600" />
                  <p className="text-sm">Đang tải danh sách người dùng...</p>
                </div>
              ) : users.length === 0 ? (
                <div className="py-16 text-center text-slate-400">
                  Không tìm thấy tài khoản người dùng nào.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/75 text-slate-600 font-semibold text-xs uppercase">
                        <th className="py-3 px-4">Tài Khoản / Cán Bộ</th>
                        <th className="py-3 px-4">Đơn Vị Công Tác</th>
                        <th className="py-3 px-4">Liên Hệ</th>
                        <th className="py-3 px-4">Vai Trò Được Cấp (RBAC)</th>
                        <th className="py-3 px-4 text-center">Trạng Thái</th>
                        <th className="py-3 px-4 text-right">Thao Tác Admin</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {users.map((u) => (
                        <tr key={u.userId} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 font-semibold flex items-center justify-center text-xs shrink-0">
                                {getInitials(u.fullName)}
                              </div>
                              <div>
                                <div className="font-bold text-slate-800 text-sm">{u.fullName}</div>
                                <div className="text-xs font-mono text-blue-700">@{u.username}</div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="font-medium text-slate-700 text-xs px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200">
                              {u.unitName}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-600">
                            <div>{u.email || '—'}</div>
                            <div className="text-slate-400">{u.phone || '—'}</div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex flex-wrap gap-1">
                              {(u.roleCodes || []).map((code) => (
                                <span
                                  key={code}
                                  className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${getRoleBadge(code)}`}
                                >
                                  {code}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                u.active
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                              }`}
                            >
                              {u.active ? 'Hoạt động' : 'Đã khóa'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => {
                                  setSelectedUser(u)
                                  setUserModalOpen(true)
                                }}
                                title="Chỉnh sửa tài khoản & vai trò"
                                className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition border border-transparent hover:border-blue-200"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => {
                                  setResetTargetUser(u)
                                  setResetModalOpen(true)
                                }}
                                title="Cấp lại mật khẩu"
                                className="p-1.5 text-slate-600 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition border border-transparent hover:border-amber-200"
                              >
                                <KeyRound className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleToggleStatus(u)}
                                title={u.active ? 'Khóa tài khoản này' : 'Mở khóa tài khoản này'}
                                className={`p-1.5 rounded-lg transition border ${
                                  u.active
                                    ? 'text-slate-600 hover:text-rose-600 hover:bg-rose-50 border-transparent hover:border-rose-200'
                                    : 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border-emerald-200'
                                }`}
                              >
                                {u.active ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 2: QUẢN LÝ CƠ CẤU 10 ĐƠN VỊ
           ========================================================================= */}
        {activeTab === 'UNITS' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl border border-indigo-100">
                  <Building2 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-base">
                    Danh Mục Cơ Cấu Tổ Chức 10 Đơn Vị Phòng Ban
                  </h3>
                  <p className="text-xs text-slate-500">
                    Cấu hình danh mục khoa đào tạo, viện nghiên cứu và phòng ban chức năng
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  setSelectedUnit(null)
                  setUnitModalOpen(true)
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs transition"
              >
                <Plus className="w-4 h-4" />
                <span>Thêm Đơn Vị Mới</span>
              </button>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
              {loadingUnits ? (
                <div className="py-20 text-center text-slate-400 flex flex-col items-center justify-center gap-3">
                  <RefreshCw className="w-7 h-7 animate-spin text-blue-600" />
                  <p className="text-sm">Đang tải danh sách đơn vị...</p>
                </div>
              ) : units.length === 0 ? (
                <div className="py-16 text-center text-slate-400">
                  Chưa có đơn vị phòng ban nào.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/75 text-slate-600 font-semibold text-xs uppercase">
                        <th className="py-3 px-4">ID</th>
                        <th className="py-3 px-4">Mã Đơn Vị</th>
                        <th className="py-3 px-4">Tên Đơn Vị / Khoa Phòng</th>
                        <th className="py-3 px-4">Mô Tả Chức Năng</th>
                        <th className="py-3 px-4 text-center">Trạng Thái</th>
                        <th className="py-3 px-4 text-right">Thao Tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {units.map((u) => (
                        <tr key={u.unitId} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3.5 px-4 font-mono text-xs text-slate-400">
                            #{u.unitId}
                          </td>
                          <td className="py-3.5 px-4 font-mono font-bold text-xs text-blue-700">
                            {u.unitCode}
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-slate-800">
                            {u.unitName}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-600 max-w-md truncate">
                            {u.description || 'Chưa có mô tả'}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                u.isActive
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-slate-100 text-slate-600 border border-slate-200'
                              }`}
                            >
                              {u.isActive ? 'Đang hoạt động' : 'Tạm ẩn'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <button
                              onClick={() => {
                                setSelectedUnit(u)
                                setUnitModalOpen(true)
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold text-blue-700 hover:text-white bg-blue-50 hover:bg-blue-600 rounded-lg transition"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Sửa</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

      </div>

      {/* ==================== MODALS ==================== */}
      {/* 1. Modal Thêm/Sửa Người Dùng */}
      <UserModal
        isOpen={userModalOpen}
        onClose={() => setUserModalOpen(false)}
        user={selectedUser}
        units={units}
        token={token}
        onSuccess={(msg) => {
          showToast(msg)
          loadUsers()
          loadStats()
        }}
      />

      {/* 2. Modal Cấp Lại Mật Khẩu */}
      <ResetPasswordModal
        isOpen={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        user={resetTargetUser}
        token={token}
        onSuccess={(msg) => showToast(msg)}
      />

      {/* 3. Modal Thêm/Sửa Đơn Vị */}
      <UnitModal
        isOpen={unitModalOpen}
        onClose={() => setUnitModalOpen(false)}
        unit={selectedUnit}
        token={token}
        onSuccess={(msg) => {
          showToast(msg)
          loadUnits()
          loadStats()
        }}
      />
    </div>
  )
}
