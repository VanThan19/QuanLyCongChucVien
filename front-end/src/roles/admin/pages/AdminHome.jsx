import { useState, useEffect, useCallback, useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Shield, Users, Building2, UserPlus, KeyRound, Lock, Unlock,
  Search, Edit3, Plus, RefreshCw, CheckCircle2, AlertCircle,
  Download, BarChart3
} from 'lucide-react'
import { useAuth } from '@/shared/auth/useAuth'
import EnterpriseHeader from '@/shared/components/EnterpriseHeader'
import LoadError from '@/shared/components/LoadError'
import StatsBar from '@/shared/components/StatsBar'
import { TABLE_CLASSES } from '@/shared/components/DataTable'
import UserModal from '../components/UserModal'
import ResetPasswordModal from '../components/ResetPasswordModal'
import UnitModal from '../components/UnitModal'
import {
  fetchAdminDashboardStats,
  fetchUsers,
  fetchAdminUnits,
  toggleUserStatus,
  backupDatabase,
} from '../api/adminApi'

const getInitials = (fullName = '') => {
  if (!fullName) return 'AD'
  const parts = fullName.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase()
}

const ROLE_LABELS = {
  ADMIN: 'Quản trị hệ thống',
  HR_MANAGER: 'Trưởng phòng TCCB',
  BOARD: 'Ban Giám hiệu',
  UNIT_MANAGER: 'Trưởng đơn vị',
  HR_OFFICER: 'Chuyên viên nhân sự',
  EMPLOYEE: 'Cán bộ, công chức, viên chức',
}

export default function AdminHome() {
  const { token, user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  // Tabs: USERS, UNITS, STATS
  const [activeTab, setActiveTab] = useState('USERS')

  const [backingUp, setBackingUp] = useState(false)
  const handleBackup = async () => {
    setBackingUp(true)
    try {
      const result = await backupDatabase(token)
      showToast(`Đã sao lưu CSDL vào ${result.path} (trên máy chạy SQL Server).`)
    } catch (err) {
      showToast(err.message || 'Sao lưu thất bại.', 'error')
    } finally {
      setBackingUp(false)
    }
  }

  const handleTabChange = (tabKey, hashKey) => {
    setActiveTab(tabKey)
    navigate(`/admin${hashKey}`, { replace: true })
  }

  useEffect(() => {
    const hash = location.hash
    if (hash === '#units') setActiveTab('UNITS')
    else if (hash === '#stats') setActiveTab('STATS')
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

  const loadStats = useCallback(async () => {
    try {
      const data = await fetchAdminDashboardStats(token)
      setStats(data)
    } catch (err) {
      console.error('Lỗi tải stats admin:', err)
      showToast('Không thể tải thống kê hạ tầng', 'error')
    }
  }, [token, showToast])

  useEffect(() => {
    loadStats()
  }, [loadStats])

  // ================= 2. USERS MANAGEMENT =================
  const [users, setUsers] = useState([])
  const [loadingUsers, setLoadingUsers] = useState(false)
  const [usersError, setUsersError] = useState('')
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
  const [unitsError, setUnitsError] = useState('')
  const [unitModalOpen, setUnitModalOpen] = useState(false)
  const [selectedUnit, setSelectedUnit] = useState(null)

  const loadUnits = useCallback(async () => {
    try {
      setLoadingUnits(true)
      const data = await fetchAdminUnits(token)
      setUnits(Array.isArray(data) ? data : [])
      setUnitsError('')
    } catch (err) {
      console.error('Lỗi tải danh mục đơn vị:', err)
      setUnits([])
      setUnitsError(err?.message || 'Lỗi máy chủ')
    } finally {
      setLoadingUnits(false)
    }
  }, [token])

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
      setUsersError('')
    } catch (err) {
      console.error('Lỗi tải danh sách người dùng:', err)
      setUsers([])
      setUsersError(err?.message || 'Lỗi máy chủ')
    } finally {
      setLoadingUsers(false)
    }
  }, [keyword, selectedUnitFilter, selectedRoleFilter, token])

  useEffect(() => {
    loadUnits()
  }, [loadUnits])

  useEffect(() => {
    if (activeTab === 'USERS' || activeTab === 'STATS') {
      loadUsers()
    }
  }, [activeTab, loadUsers])

  const roleSummary = useMemo(() => {
    const counts = {}
    Object.keys(ROLE_LABELS).forEach((k) => {
      counts[k] = { code: k, label: ROLE_LABELS[k], total: 0, active: 0, locked: 0 }
    })
    users.forEach((u) => {
      ;(u.roleCodes || []).forEach((code) => {
        if (!counts[code]) {
          counts[code] = { code, label: code, total: 0, active: 0, locked: 0 }
        }
        counts[code].total += 1
        if (u.active) counts[code].active += 1
        else counts[code].locked += 1
      })
    })
    return Object.values(counts)
  }, [users])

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
    <div className="min-h-screen bg-[#F1F5F9] pb-12 font-sans text-gray-800 antialiased">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-16 right-5 z-50 flex items-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2.5 shadow-md">
          {toastMessage.type === 'error' ? (
            <AlertCircle className="h-4 w-4 text-rose-600" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-blue-700" />
          )}
          <span className="text-[13px] font-medium text-gray-800">{toastMessage.message}</span>
        </div>
      )}

      {/* ==================== 1. TIÊU ĐỀ NGHIỆP VỤ GỌN ==================== */}
      <EnterpriseHeader
        title="Quản trị Hệ thống &amp; Phân quyền RBAC"
        subtitle={`Quản trị viên: ${user?.fullName || 'Quản trị hệ thống'} (@${user?.username || 'admin'}) • Quản lý tài khoản, đơn vị và nhật ký truy cập`}
        actions={
          <>
            <button
              type="button"
              onClick={handleBackup}
              disabled={backingUp}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-gray-300 bg-white text-gray-800 rounded-md hover:bg-gray-50 transition disabled:opacity-50"
            >
              {backingUp ? 'Đang sao lưu...' : 'Sao lưu CSDL'}
            </button>
            <button
              onClick={() => {
                setSelectedUser(null)
                setUserModalOpen(true)
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-blue-700 text-white rounded-md hover:bg-blue-800 transition"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Tạo mới</span>
            </button>

            <button
              onClick={() => {
                setSelectedUnit(null)
                setUnitModalOpen(true)
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-gray-300 bg-white text-gray-700 rounded-md hover:bg-gray-50 transition"
            >
              <Building2 className="h-3.5 w-3.5 text-gray-600" />
              <span>Thêm đơn vị</span>
            </button>

            <button
              onClick={handleExportUsersExcel}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-gray-300 bg-white text-gray-700 rounded-md hover:bg-gray-50 transition"
            >
              <Download className="h-3.5 w-3.5 text-gray-600" />
              <span>Xuất Excel</span>
            </button>
          </>
        }
      />

      {/* Main Container */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-2 space-y-1.5">

        {/* ==================== 2. THANH THỐNG KÊ INLINE ==================== */}
        <StatsBar
          items={[
            { label: 'Tổng tài khoản', value: stats?.totalUsers ?? '—', suffix: 'tài khoản', boldValue: true },
            {
              label: 'Đang hoạt động',
              value: stats?.activeUsers ?? '—',
              suffix: `(${stats?.lockedUsers ?? '—'} đã khóa)`,
            },
            { label: 'Đơn vị trực thuộc', value: stats?.totalUnits ?? '—', suffix: 'đơn vị' },
            { label: 'Hồ sơ CSDL', value: stats?.totalEmployees ?? '—', suffix: 'hồ sơ' },
          ]}
          rightSlot={
            <button
              type="button"
              onClick={() => handleTabChange('STATS', '#stats')}
              className="text-xs text-blue-700 hover:underline font-medium"
            >
              Xem thống kê chi tiết →
            </button>
          }
        />

        {/* ==================== 3. NAVIGATION TABS ==================== */}
        <div className="flex items-center border-b border-gray-200 overflow-x-auto gap-0.5">
          <button
            onClick={() => handleTabChange('USERS', '#users')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border-b-2 transition whitespace-nowrap ${
              activeTab === 'USERS'
                ? 'border-blue-700 text-blue-700 bg-white font-semibold'
                : 'border-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-50 font-medium'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span>Tài Khoản ({users.length})</span>
          </button>

          <button
            onClick={() => handleTabChange('UNITS', '#units')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border-b-2 transition whitespace-nowrap ${
              activeTab === 'UNITS'
                ? 'border-blue-700 text-blue-700 bg-white font-semibold'
                : 'border-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-50 font-medium'
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            <span>Đơn Vị ({units.length})</span>
          </button>

          <button
            onClick={() => handleTabChange('STATS', '#stats')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border-b-2 transition whitespace-nowrap ${
              activeTab === 'STATS'
                ? 'border-blue-700 text-blue-700 bg-white font-semibold'
                : 'border-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-50 font-medium'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Thống Kê Hệ Thống</span>
          </button>
        </div>

        {/* =========================================================================
            TAB 1: QUẢN LÝ TÀI KHOẢN VÀ PHÂN QUYỀN
           ========================================================================= */}
        {activeTab === 'USERS' && (
          <div className="space-y-2.5">
            {/* Bộ lọc và Tìm kiếm */}
            <div className="border border-gray-200 bg-white px-3 py-2 flex flex-col md:flex-row md:items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-gray-400" />
                  <select
                    value={selectedUnitFilter}
                    onChange={(e) => setSelectedUnitFilter(e.target.value)}
                    className="px-2.5 py-1 text-xs font-medium bg-white border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-700 focus:border-blue-700 outline-none"
                  >
                    <option value="">-- Tất cả đơn vị --</option>
                    {units.map((u) => (
                      <option key={u.unitId} value={String(u.unitId)}>
                        {u.unitName}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-gray-400" />
                  <select
                    value={selectedRoleFilter}
                    onChange={(e) => setSelectedRoleFilter(e.target.value)}
                    className="px-2.5 py-1 text-xs font-medium bg-white border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-700 focus:border-blue-700 outline-none"
                  >
                    <option value="">-- Tất cả vai trò --</option>
                    <option value="ADMIN">Quản trị hệ thống (ADMIN)</option>
                    <option value="HR_MANAGER">Trưởng phòng TCCB (HR_MANAGER)</option>
                    <option value="BOARD">Ban Giám hiệu (BOARD)</option>
                    <option value="UNIT_MANAGER">Trưởng đơn vị (UNIT_MANAGER)</option>
                    <option value="HR_OFFICER">Chuyên viên nhân sự (HR_OFFICER)</option>
                    <option value="EMPLOYEE">Cán bộ, công chức, viên chức (EMPLOYEE)</option>
                  </select>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    setKeyword(searchInput)
                  }}
                  className="flex items-center gap-1.5"
                >
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1.5 pointer-events-none" />
                    <input
                      type="text"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      placeholder="Tìm username, họ tên, email..."
                      className="w-52 pl-8 pr-2.5 py-1 text-xs bg-white border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-700 focus:border-blue-700 outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-3 py-1 bg-blue-700 hover:bg-blue-800 text-white rounded-md text-xs font-medium transition"
                  >
                    Tìm
                  </button>
                </form>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="text-xs text-gray-500 tabular-nums">
                  Tổng: <strong className="text-gray-900">{users.length}</strong> tài khoản
                </div>
                <button
                  onClick={() => {
                    setSelectedUser(null)
                    setUserModalOpen(true)
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-700 hover:bg-blue-800 text-white rounded-md text-xs font-medium transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tạo mới</span>
                </button>
              </div>
            </div>

            {/* Bảng người dùng */}
            <div className={TABLE_CLASSES.wrapper}>
              {loadingUsers ? (
                <div className="py-12 text-center text-gray-400 flex flex-col items-center justify-center gap-2">
                  <RefreshCw className="w-5 h-5 animate-spin text-blue-700" />
                  <p className="text-xs">Đang tải danh sách người dùng...</p>
                </div>
              ) : usersError ? (
                <LoadError what="danh sách tài khoản" message={usersError} />
              ) : users.length === 0 ? (
                <div className="py-12 text-center text-xs text-gray-400">
                  Không tìm thấy tài khoản người dùng nào.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className={TABLE_CLASSES.table}>
                    <thead>
                      <tr className={TABLE_CLASSES.theadRow}>
                        <th className={TABLE_CLASSES.th}>Tài Khoản / Cán Bộ</th>
                        <th className={TABLE_CLASSES.th}>Đơn Vị Công Tác</th>
                        <th className={TABLE_CLASSES.th}>Liên Hệ</th>
                        <th className={TABLE_CLASSES.th}>Vai Trò (RBAC)</th>
                        <th className={`${TABLE_CLASSES.th} text-center`}>Trạng Thái</th>
                        <th className={`${TABLE_CLASSES.thLast} text-center`}>Thao Tác</th>
                      </tr>
                    </thead>
                    <tbody className={TABLE_CLASSES.tbody}>
                      {users.map((u) => (
                        <tr key={u.userId} className={TABLE_CLASSES.tr}>
                          <td className={TABLE_CLASSES.td}>
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-sm bg-gray-100 border border-gray-300 text-gray-700 font-semibold flex items-center justify-center text-[10px] shrink-0">
                                {getInitials(u.fullName)}
                              </div>
                              <div>
                                <div className="font-medium text-gray-900 leading-tight">{u.fullName}</div>
                                <div className="text-[11px] font-mono text-gray-500">@{u.username}</div>
                              </div>
                            </div>
                          </td>
                          <td className={`${TABLE_CLASSES.td} text-xs text-gray-700`}>
                            {u.unitName || '—'}
                          </td>
                          <td className={`${TABLE_CLASSES.td} text-xs text-gray-600`}>
                            <div>{u.email || '—'}</div>
                            <div className="text-[11px] text-gray-400">{u.phone || '—'}</div>
                          </td>
                          <td className={TABLE_CLASSES.td}>
                            <div className="flex flex-wrap gap-1">
                              {(u.roleCodes || []).map((code) => (
                                <span
                                  key={code}
                                  className="px-1.5 py-0 rounded-sm text-[10.5px] font-medium bg-gray-100 text-gray-700 border border-gray-300 leading-5"
                                >
                                  {code}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className={`${TABLE_CLASSES.td} text-center`}>
                            <span
                              className={`inline-block px-1.5 py-0 rounded-sm text-[11px] font-medium border leading-5 ${
                                u.active
                                  ? 'bg-gray-100 text-gray-800 border-gray-300'
                                  : 'bg-rose-50 text-rose-700 border-rose-300'
                              }`}
                            >
                              {u.active ? 'Hoạt động' : 'Đã khóa'}
                            </span>
                          </td>
                          <td className={`${TABLE_CLASSES.tdLast} text-center`}>
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => {
                                  setSelectedUser(u)
                                  setUserModalOpen(true)
                                }}
                                className="text-xs text-blue-700 hover:underline px-1"
                              >
                                Sửa
                              </button>
                              <span className="text-gray-300">|</span>
                              <button
                                onClick={() => {
                                  setResetTargetUser(u)
                                  setResetModalOpen(true)
                                }}
                                title="Cấp lại mật khẩu"
                                className="inline-flex items-center gap-0.5 text-xs text-gray-600 hover:text-gray-900 hover:underline px-1"
                              >
                                <KeyRound className="w-3 h-3" />
                                <span>Đổi MK</span>
                              </button>
                              <button
                                onClick={() => handleToggleStatus(u)}
                                disabled={u.userId === user?.userId}
                                title={u.userId === user?.userId ? 'Không thể tự khóa tài khoản đang đăng nhập' : undefined}
                                className={`disabled:cursor-not-allowed disabled:opacity-40 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium text-white transition ${
                                  u.active
                                    ? 'bg-gray-800 hover:bg-gray-900'
                                    : 'bg-blue-700 hover:bg-blue-800'
                                }`}
                              >
                                {u.active ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                                <span>{u.active ? 'Khóa' : 'Mở khóa'}</span>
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
          <div className="space-y-2.5">
            <div className="border border-gray-200 bg-white px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div>
                <h3 className="font-semibold text-gray-900 text-[13px]">
                  Danh Mục Cơ Cấu Tổ Chức Đơn Vị Trực Thuộc
                </h3>
                <p className="text-xs text-gray-500">
                  Cấu hình mã đơn vị, tên phòng ban và bộ phận chuyên môn trong cơ quan
                </p>
              </div>

              <button
                onClick={() => {
                  setSelectedUnit(null)
                  setUnitModalOpen(true)
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white rounded-md text-xs font-medium transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tạo mới</span>
              </button>
            </div>

            <div className={TABLE_CLASSES.wrapper}>
              {loadingUnits ? (
                <div className="py-12 text-center text-gray-400 flex flex-col items-center justify-center gap-2">
                  <RefreshCw className="w-5 h-5 animate-spin text-blue-700" />
                  <p className="text-xs">Đang tải danh sách đơn vị...</p>
                </div>
              ) : unitsError ? (
                <LoadError what="danh sách đơn vị" message={unitsError} />
              ) : units.length === 0 ? (
                <div className="py-12 text-center text-xs text-gray-400">
                  Chưa có đơn vị phòng ban nào.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className={TABLE_CLASSES.table}>
                    <thead>
                      <tr className={TABLE_CLASSES.theadRow}>
                        <th className={`${TABLE_CLASSES.th} w-14 text-center`}>ID</th>
                        <th className={TABLE_CLASSES.th}>Mã Đơn Vị</th>
                        <th className={TABLE_CLASSES.th}>Tên Đơn Vị / Bộ Phận</th>
                        <th className={TABLE_CLASSES.th}>Mô Tả Chức Năng</th>
                        <th className={`${TABLE_CLASSES.th} text-center`}>Trạng Thái</th>
                        <th className={`${TABLE_CLASSES.thLast} text-center`}>Thao Tác</th>
                      </tr>
                    </thead>
                    <tbody className={TABLE_CLASSES.tbody}>
                      {units.map((u) => (
                        <tr key={u.unitId} className={TABLE_CLASSES.tr}>
                          <td className={`${TABLE_CLASSES.td} text-center font-mono text-xs text-gray-400 tabular-nums`}>
                            #{u.unitId}
                          </td>
                          <td className={`${TABLE_CLASSES.td} font-mono font-semibold text-xs text-gray-800`}>
                            {u.unitCode}
                          </td>
                          <td className={`${TABLE_CLASSES.td} font-medium text-gray-900`}>
                            {u.unitName}
                          </td>
                          <td className={`${TABLE_CLASSES.td} text-xs text-gray-600 max-w-md truncate`}>
                            {u.description || 'Chưa có mô tả'}
                          </td>
                          <td className={`${TABLE_CLASSES.td} text-center`}>
                            <span
                              className={`inline-block px-1.5 py-0 rounded-sm text-[11px] font-medium border leading-5 ${
                                u.isActive
                                  ? 'bg-gray-100 text-gray-800 border-gray-300'
                                  : 'bg-gray-50 text-gray-500 border-gray-200'
                              }`}
                            >
                              {u.isActive ? 'Đang hoạt động' : 'Tạm ẩn'}
                            </span>
                          </td>
                          <td className={`${TABLE_CLASSES.tdLast} text-center`}>
                            <button
                              onClick={() => {
                                setSelectedUnit(u)
                                setUnitModalOpen(true)
                              }}
                              className="inline-flex items-center gap-1 text-xs text-blue-700 hover:underline"
                            >
                              <Edit3 className="w-3 h-3" />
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

        {/* =========================================================================
            TAB 3: THỐNG KÊ HỆ THỐNG
           ========================================================================= */}
        {activeTab === 'STATS' && (
          <div className="space-y-2.5">
            <div className={TABLE_CLASSES.wrapper}>
              <div className="px-4 py-2 border-b border-gray-200 flex items-center justify-between">
                <h3 className="font-semibold text-gray-900 text-[13px]">
                  Phân Bổ Tài Khoản Theo Nhóm Quyền (RBAC)
                </h3>
                <button
                  onClick={() => {
                    loadStats()
                    loadUsers()
                  }}
                  className="inline-flex items-center gap-1 text-xs text-gray-700 font-medium px-2.5 py-1 rounded-md border border-gray-300 bg-white hover:bg-gray-50 transition"
                >
                  <RefreshCw className={`w-3 h-3 ${loadingUsers ? 'animate-spin' : ''}`} />
                  Làm mới
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className={TABLE_CLASSES.table}>
                  <thead>
                    <tr className={TABLE_CLASSES.theadRow}>
                      <th className={TABLE_CLASSES.th}>Mã Quyền</th>
                      <th className={TABLE_CLASSES.th}>Tên Nhóm Vai Trò</th>
                      <th className={`${TABLE_CLASSES.th} text-right`}>Tổng Tài Khoản</th>
                      <th className={`${TABLE_CLASSES.th} text-right`}>Đang Hoạt Động</th>
                      <th className={`${TABLE_CLASSES.thLast} text-right`}>Đang Khóa</th>
                    </tr>
                  </thead>
                  <tbody className={TABLE_CLASSES.tbody}>
                    {roleSummary.map((r) => (
                      <tr key={r.code} className={TABLE_CLASSES.tr}>
                        <td className={`${TABLE_CLASSES.td} font-mono text-xs font-semibold text-gray-800`}>
                          {r.code}
                        </td>
                        <td className={`${TABLE_CLASSES.td} text-gray-900 font-medium`}>
                          {r.label}
                        </td>
                        <td className={`${TABLE_CLASSES.td} text-right font-semibold text-gray-900 tabular-nums`}>
                          {r.total}
                        </td>
                        <td className={`${TABLE_CLASSES.td} text-right text-gray-800 tabular-nums`}>
                          {r.active}
                        </td>
                        <td className={`${TABLE_CLASSES.tdLast} text-right tabular-nums ${r.locked > 0 ? 'text-rose-700 font-semibold' : 'text-gray-400'}`}>
                          {r.locked}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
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
        isSelf={Boolean(selectedUser) && selectedUser.userId === user?.userId}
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
