import { useState, useEffect, useMemo, useCallback } from 'react'
import { useLocation, useNavigate, Link } from 'react-router-dom'
import {
  Users, Building2, Search, Filter, RefreshCw, FileText,
  FileCheck, Download, Plus, Eye, Edit3, Trash2, CheckCircle2,
  AlertCircle, Shield, Award, Calendar, GraduationCap, Clock,
  ChevronLeft, ChevronRight, X, User, Phone, Mail, FileSpreadsheet
} from 'lucide-react'
import { useAuth } from '@/shared/auth/useAuth'
import {
  fetchEmployees,
  fetchUnits,
  fetchProfileRequests,
  reviewProfileRequest,
} from '@/roles/hr-manager/api/hrManagerApi'

const getAvatarColor = (gender = 'Nam', name = '') => {
  if (gender === 'Nữ') return 'bg-rose-50 text-rose-700 border-rose-200'
  const code = (name.charCodeAt(0) || 0) % 3
  if (code === 0) return 'bg-blue-50 text-blue-700 border-blue-200'
  if (code === 1) return 'bg-teal-50 text-teal-700 border-teal-200'
  return 'bg-indigo-50 text-indigo-700 border-indigo-200'
}

const getInitials = (fullName = '') => {
  if (!fullName) return 'CB'
  const parts = fullName.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase()
}

export default function HrOfficerHome() {
  const { token, user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  // Tabs: DIRECTORY, VERIFICATION, SALARY
  const [activeTab, setActiveTab] = useState('DIRECTORY')

  const handleTabChange = (tabKey, hashKey) => {
    setActiveTab(tabKey)
    navigate(`/hr-officer${hashKey}`, { replace: true })
  }

  useEffect(() => {
    const hash = location.hash
    if (hash === '#verification' || hash === '#requests') setActiveTab('VERIFICATION')
    else if (hash === '#salary') setActiveTab('SALARY')
    else if (hash === '#directory' || !hash) setActiveTab('DIRECTORY')
  }, [location.hash])

  // Toast
  const [toastMessage, setToastMessage] = useState(null)
  const showToast = useCallback((message, type = 'success') => {
    setToastMessage({ message, type })
    setTimeout(() => setToastMessage(null), 3500)
  }, [])

  // ================= 1. DANH MỤC 10 ĐƠN VỊ =================
  const [units, setUnits] = useState([])
  useEffect(() => {
    fetchUnits(token)
      .then((res) => setUnits(Array.isArray(res) ? res : []))
      .catch((err) => console.error('Lỗi nạp danh mục đơn vị:', err))
  }, [token])

  // ================= 2. TAB 1: DANH BẠ CÁN BỘ TOÀN TRƯỜNG =================
  const [employees, setEmployees] = useState([])
  const [loadingEmployees, setLoadingEmployees] = useState(false)
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(10)
  const [totalPages, setTotalPages] = useState(1)
  const [totalElements, setTotalElements] = useState(0)
  const [keyword, setKeyword] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [selectedUnitFilter, setSelectedUnitFilter] = useState('')
  const [quickFilter, setQuickFilter] = useState('ALL') // ALL, GIANG_VIEN, CHUYEN_VIEN, NU, NAM, DANG_VIEN

  const loadEmployees = useCallback(async () => {
    try {
      setLoadingEmployees(true)
      const res = await fetchEmployees(
        {
          keyword,
          unitId: selectedUnitFilter,
          page,
          size,
        },
        token
      )
      setEmployees(res.content || [])
      setTotalPages(res.totalPages || 1)
      setTotalElements(res.totalElements || 0)
    } catch (err) {
      console.error('Lỗi tải danh sách cán bộ:', err)
      showToast('Lỗi khi tải danh bạ cán bộ', 'error')
    } finally {
      setLoadingEmployees(false)
    }
  }, [keyword, selectedUnitFilter, page, size, token, showToast])

  useEffect(() => {
    if (activeTab === 'DIRECTORY' || activeTab === 'SALARY') {
      loadEmployees()
    }
  }, [activeTab, loadEmployees])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    setKeyword(searchInput.trim())
    setPage(0)
  }

  // Lọc client cho quick filter chips
  const filteredEmployees = useMemo(() => {
    if (quickFilter === 'ALL') return employees
    if (quickFilter === 'GIANG_VIEN') {
      return employees.filter(e => (e.currentPosition || '').toLowerCase().includes('giảng viên'))
    }
    if (quickFilter === 'CHUYEN_VIEN') {
      return employees.filter(e => (e.currentPosition || '').toLowerCase().includes('chuyên viên'))
    }
    if (quickFilter === 'NU') {
      return employees.filter(e => e.gender === 'Nữ')
    }
    if (quickFilter === 'NAM') {
      return employees.filter(e => e.gender === 'Nam')
    }
    if (quickFilter === 'DANG_VIEN') {
      return employees.filter(e => !!e.partyJoinDate)
    }
    return employees
  }, [employees, quickFilter])

  // Thống kê nhanh
  const stats = useMemo(() => {
    const total = totalElements || employees.length
    const femaleCount = employees.filter(e => e.gender === 'Nữ').length
    const doctorMasterCount = employees.filter(e => 
      (e.highestQualification || '').includes('Thạc sĩ') || 
      (e.highestQualification || '').includes('Tiến sĩ')
    ).length

    return {
      total,
      femalePercent: total > 0 ? Math.round((femaleCount / (employees.length || 1)) * 100) : 48,
      highDegreePercent: total > 0 ? Math.round((doctorMasterCount / (employees.length || 1)) * 100) : 65,
    }
  }, [employees, totalElements])

  // ================= 3. TAB 2: THẨM TRA YÊU CẦU BỔ SUNG LÝ LỊCH =================
  const [requests, setRequests] = useState([])
  const [loadingRequests, setLoadingRequests] = useState(false)
  const [requestStatusFilter, setRequestStatusFilter] = useState('ALL')
  const [selectedRequest, setSelectedRequest] = useState(null)
  const [reviewModalOpen, setReviewModalOpen] = useState(false)
  const [reviewAction, setReviewAction] = useState('APPROVED')
  const [reviewNote, setReviewNote] = useState('')
  const [submittingReview, setSubmittingReview] = useState(false)

  const loadRequests = useCallback(async () => {
    try {
      setLoadingRequests(true)
      const data = await fetchProfileRequests({ status: requestStatusFilter }, token)
      setRequests(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Lỗi tải danh sách yêu cầu lý lịch:', err)
      showToast('Không thể tải yêu cầu bổ sung lý lịch', 'error')
    } finally {
      setLoadingRequests(false)
    }
  }, [requestStatusFilter, token, showToast])

  useEffect(() => {
    if (activeTab === 'VERIFICATION') {
      loadRequests()
    }
  }, [activeTab, loadRequests])

  const pendingRequestsCount = useMemo(() => {
    return requests.filter(r => r.requestStatus === 'PENDING').length
  }, [requests])

  const handleOpenReview = (req, action) => {
    setSelectedRequest(req)
    setReviewAction(action)
    setReviewNote(action === 'APPROVED' ? 'Chuyên viên TCCB đã thẩm tra hồ sơ giấy hợp lệ, đồng ý phê duyệt.' : '')
    setReviewModalOpen(true)
  }

  const handleConfirmReview = async () => {
    if (!selectedRequest) return
    try {
      setSubmittingReview(true)
      await reviewProfileRequest(
        selectedRequest.requestId,
        {
          action: reviewAction,
          reviewNote: reviewNote.trim(),
        },
        token
      )
      showToast(`Đã ${reviewAction === 'APPROVED' ? 'thẩm định phê duyệt' : 'từ chối'} yêu cầu thành công`)
      setReviewModalOpen(false)
      loadRequests()
    } catch (err) {
      showToast(err?.message || 'Có lỗi khi thẩm định yêu cầu', 'error')
    } finally {
      setSubmittingReview(false)
    }
  }

  // ================= 4. XUẤT EXCEL DANH BẠ TOÀN TRƯỜNG =================
  const handleExportStaffList = () => {
    if (!employees || employees.length === 0) {
      showToast('Không có dữ liệu cán bộ để xuất', 'error')
      return
    }
    const headers = [
      'STT', 'Mã Cán Bộ', 'Họ và Tên', 'Giới Tính', 'Ngày Sinh',
      'Đơn Vị Công Tác', 'Chức Vụ Hiện Tại', 'Ngạch Viên Chức',
      'Học Vị Cao Nhất', 'Số CCCD', 'Trạng Thái'
    ]
    const rows = employees.map((emp, idx) => [
      idx + 1,
      emp.employeeCode || '',
      `"${emp.birthName || ''}"`,
      emp.gender || 'Nam',
      emp.dateOfBirth || '',
      `"${emp.unitName || 'Chưa gán đơn vị'}"`,
      `"${emp.currentPosition || 'Cán bộ'}"`,
      `"${emp.civilServiceRank || ''}"`,
      `"${emp.highestQualification || ''}"`,
      `'${emp.identityNumber || ''}'`,
      emp.profileStatus === 'APPROVED' ? 'Đã chuẩn hóa' : 'Đang cập nhật'
    ])
    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `Danh_Sach_Can_Bo_Toan_Truong_${new Date().getFullYear()}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    showToast('Đã xuất danh bạ cán bộ toàn trường (Excel) thành công!')
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-16 font-sans text-slate-800 antialiased">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-5 z-50 flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-lg animate-in fade-in slide-in-from-top-2">
          {toastMessage.type === 'error' ? (
            <AlertCircle className="h-5 w-5 text-rose-500" />
          ) : (
            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
          )}
          <span className="text-sm font-medium text-slate-700">{toastMessage.message}</span>
        </div>
      )}

      {/* Main Container */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-4 sm:pt-5 space-y-4">

        {/* ==================== 1. COMPACT GOV ACTION BAR ==================== */}
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-2xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Trái: Thông tin cơ quan & thống kê inline */}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 rounded bg-teal-50 px-2 py-0.5 text-xs font-bold text-teal-800 border border-teal-200">
                  <Shield className="h-3.5 w-3.5" />
                  <span>Nghiệp vụ TCCB</span>
                </span>
                <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight truncate">
                  Phòng Tổ Chức Cán Bộ – Quản Lý Hồ Sơ Cán Bộ Viên Chức
                </h1>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Phạm vi Toàn trường
                </span>
              </div>

              {/* Dải thống kê cô đọng 1 hàng */}
              <div className="flex items-center gap-3 sm:gap-5 mt-2 text-xs text-slate-600 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-blue-600" />
                  <span>Tổng cán bộ: <strong className="text-slate-900 font-bold">{totalElements}</strong></span>
                </div>
                <span className="text-slate-300 hidden sm:inline">•</span>
                <div className="flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Cơ cấu: <strong className="text-slate-900 font-bold">10</strong> đơn vị trực thuộc</span>
                </div>
                <span className="text-slate-300 hidden sm:inline">•</span>
                <div className="flex items-center gap-1.5">
                  <GraduationCap className="w-3.5 h-3.5 text-purple-600" />
                  <span>Sau ĐH: <strong className="text-slate-900 font-bold">{stats.highDegreePercent}%</strong></span>
                </div>
                {pendingRequestsCount > 0 && (
                  <>
                    <span className="text-slate-300 hidden sm:inline">•</span>
                    <button
                      onClick={() => handleTabChange('VERIFICATION', '#verification')}
                      className="flex items-center gap-1.5 text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-200 hover:bg-amber-100 transition"
                    >
                      <Clock className="w-3.5 h-3.5 text-amber-600" />
                      <span>{pendingRequestsCount} hồ sơ chờ thẩm tra →</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Phải: Nút tác vụ nhanh */}
            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <button
                onClick={handleExportStaffList}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                <Download className="h-4 w-4 text-emerald-600" />
                <span>Xuất Excel</span>
              </button>

              <button
                onClick={() => {
                  loadEmployees()
                  if (activeTab === 'VERIFICATION') loadRequests()
                }}
                title="Làm mới dữ liệu"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 transition"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${(loadingEmployees || loadingRequests) ? 'animate-spin text-teal-600' : ''}`} />
                <span className="hidden sm:inline">Làm mới</span>
              </button>
            </div>
          </div>
        </div>

        {/* ==================== 2. SUB-TABS ĐỒNG BỘ 2 CHIỀU VỚI SIDEBAR ==================== */}
        <div className="flex items-center border-b border-slate-200 overflow-x-auto scrollbar-none gap-6 text-sm">
          <button
            onClick={() => handleTabChange('DIRECTORY', '#directory')}
            className={`flex items-center gap-2 py-2.5 font-semibold border-b-2 transition -mb-px whitespace-nowrap ${
              activeTab === 'DIRECTORY'
                ? 'border-teal-600 text-teal-700 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Danh Bạ Cán Bộ Toàn Trường ({totalElements})</span>
          </button>

          <button
            onClick={() => handleTabChange('VERIFICATION', '#verification')}
            className={`flex items-center gap-2 py-2.5 font-semibold border-b-2 transition -mb-px whitespace-nowrap ${
              activeTab === 'VERIFICATION'
                ? 'border-blue-600 text-blue-700 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileCheck className="w-4 h-4" />
            <span>Rà Soát & Thẩm Định Lý Lịch</span>
            {pendingRequestsCount > 0 && (
              <span className={`px-1.5 py-0.2 rounded-full text-xs font-bold ${
                activeTab === 'VERIFICATION' ? 'bg-blue-100 text-blue-800' : 'bg-rose-500 text-white'
              }`}>
                {pendingRequestsCount}
              </span>
            )}
          </button>

          <button
            onClick={() => handleTabChange('SALARY', '#salary')}
            className={`flex items-center gap-2 py-2.5 font-semibold border-b-2 transition -mb-px whitespace-nowrap ${
              activeTab === 'SALARY'
                ? 'border-indigo-600 text-indigo-700 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Theo Dõi Diễn Biến Lương & Bổ Nhiệm</span>
          </button>
        </div>

        {/* ==================== 3. NỘI DUNG TỪNG TAB ==================== */}

        {/* TAB 1: DANH BẠ CÁN BỘ TOÀN TRƯỜNG */}
        {activeTab === 'DIRECTORY' && (
          <div className="space-y-4">
            {/* Toolbar tìm kiếm & Lọc theo đơn vị */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
              <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                <form onSubmit={handleSearchSubmit} className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Tìm theo họ tên cán bộ, mã CB, CCCD..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-10 pr-24 py-2 text-sm text-slate-800 transition focus:border-teal-500 focus:bg-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg bg-teal-700 px-3 py-1 text-xs font-semibold text-white hover:bg-teal-800 transition"
                  >
                    Tìm kiếm
                  </button>
                </form>

                {/* Dropdown lọc theo 10 Đơn vị */}
                <div className="flex items-center gap-2">
                  <select
                    value={selectedUnitFilter}
                    onChange={(e) => {
                      setSelectedUnitFilter(e.target.value)
                      setPage(0)
                    }}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:border-teal-500"
                  >
                    <option value="">-- Tất cả 10 Đơn vị --</option>
                    {units.map((u) => (
                      <option key={u.unitId} value={u.unitId}>
                        {u.unitCode} - {u.unitName}
                      </option>
                    ))}
                  </select>

                  <select
                    value={size}
                    onChange={(e) => {
                      const newSize = Number(e.target.value)
                      setSize(newSize)
                      setPage(0)
                    }}
                    className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:border-teal-500"
                  >
                    <option value={10}>10 dòng/trang</option>
                    <option value={20}>20 dòng/trang</option>
                    <option value={50}>50 dòng/trang</option>
                  </select>
                </div>
              </div>

              {/* Quick filter chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto pt-1 border-t border-slate-100 scrollbar-none text-xs">
                <span className="text-slate-400 shrink-0 mr-1 font-medium">Lọc nhanh:</span>
                {[
                  { key: 'ALL', label: 'Tất cả' },
                  { key: 'GIANG_VIEN', label: 'Giảng viên' },
                  { key: 'CHUYEN_VIEN', label: 'Chuyên viên' },
                  { key: 'NU', label: 'Cán bộ Nữ' },
                  { key: 'NAM', label: 'Cán bộ Nam' },
                  { key: 'DANG_VIEN', label: 'Đảng viên' },
                ].map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => setQuickFilter(chip.key)}
                    className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                      quickFilter === chip.key
                        ? 'bg-teal-700 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Bảng danh sách cán bộ */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
              {loadingEmployees ? (
                <div className="py-16 text-center text-slate-500 text-sm">
                  <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-teal-600 border-t-transparent mb-2" />
                  <p>Đang tải danh bạ cán bộ toàn trường...</p>
                </div>
              ) : filteredEmployees.length === 0 ? (
                <div className="py-16 text-center text-slate-400 text-sm">
                  Không tìm thấy cán bộ nào phù hợp với điều kiện tìm kiếm.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <th className="py-3 pl-5 pr-2 w-12 text-center">STT</th>
                        <th className="py-3 px-4 min-w-[220px]">Cán Bộ / Nhân Sự</th>
                        <th className="py-3 px-4 min-w-[200px]">Đơn Vị Công Tác</th>
                        <th className="py-3 px-4 min-w-[180px]">Chức Vụ & Ngạch</th>
                        <th className="py-3 px-4 min-w-[180px]">Học Vị & Chuyên Ngành</th>
                        <th className="py-3 px-4 min-w-[130px]">CCCD Định Danh</th>
                        <th className="py-3 px-4 text-center">Trạng Thái</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {filteredEmployees.map((staff, idx) => {
                        const stt = page * size + idx + 1
                        const avatarStyle = getAvatarColor(staff.gender, staff.birthName)
                        const initials = getInitials(staff.birthName)

                        return (
                          <tr key={staff.employeeId || idx} className="hover:bg-slate-50/70 transition">
                            <td className="py-3.5 pl-5 pr-2 text-center text-xs text-slate-400 font-medium">
                              {stt}
                            </td>

                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-3">
                                <div className={`h-9 w-9 shrink-0 rounded-lg flex items-center justify-center font-bold text-xs border ${avatarStyle}`}>
                                  {initials}
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-semibold text-slate-900 truncate">
                                      {staff.birthName}
                                    </span>
                                    {staff.partyJoinDate && (
                                      <span className="rounded bg-rose-50 px-1 py-0.2 text-[10px] font-bold text-rose-600 border border-rose-200" title="Đảng viên">
                                        ★ Đảng viên
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                                    <span className="font-mono text-teal-800 font-medium">{staff.employeeCode}</span>
                                    <span>•</span>
                                    <span>{staff.gender}</span>
                                    {staff.dateOfBirth && (
                                      <>
                                        <span>•</span>
                                        <span>{new Date(staff.dateOfBirth).toLocaleDateString('vi-VN')}</span>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </td>

                            <td className="py-3.5 px-4">
                              <div className="text-xs font-semibold text-slate-800">
                                {staff.unitName || `Đơn vị ${staff.unitId}`}
                              </div>
                            </td>

                            <td className="py-3.5 px-4">
                              <div className="text-xs font-medium text-slate-800">
                                {staff.currentPosition || 'Cán bộ'}
                              </div>
                              <div className="text-[11px] text-slate-500 mt-0.5">
                                {staff.civilServiceRank || 'Chưa xếp ngạch'}
                              </div>
                            </td>

                            <td className="py-3.5 px-4">
                              <div className="text-xs font-medium text-slate-800">
                                {staff.highestQualification || 'Đại học'}
                              </div>
                              <div className="text-[11px] text-slate-400 truncate max-w-[200px]">
                                {staff.mainDuty || 'Thực hiện nhiệm vụ được giao'}
                              </div>
                            </td>

                            <td className="py-3.5 px-4 font-mono text-xs text-slate-600">
                              {staff.identityNumber || '—'}
                            </td>

                            <td className="py-3.5 px-4 text-center">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Đã chuẩn hóa
                              </span>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Phân trang */}
              <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 text-xs text-slate-600 bg-slate-50/50">
                <div>
                  Hiển thị {employees.length > 0 ? page * size + 1 : 0} – {Math.min((page + 1) * size, totalElements)} trong tổng số <strong>{totalElements}</strong> cán bộ
                </div>
                <div className="flex items-center gap-1">
                  <button
                    disabled={page <= 0}
                    onClick={() => setPage(p => Math.max(0, p - 1))}
                    className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 transition"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="px-3 py-1 font-semibold text-slate-800">
                    {page + 1} / {totalPages}
                  </span>
                  <button
                    disabled={page >= totalPages - 1}
                    onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                    className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 transition"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: RÀ SOÁT & THẨM ĐỊNH LÝ LỊCH */}
        {activeTab === 'VERIFICATION' && (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-500">Trạng thái hồ sơ:</span>
                {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setRequestStatusFilter(st)}
                    className={`px-3 py-1 text-xs font-semibold rounded-lg transition ${
                      requestStatusFilter === st
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {st === 'ALL' ? 'Tất cả' : st === 'PENDING' ? 'Chờ thẩm tra' : st === 'APPROVED' ? 'Đã duyệt' : 'Từ chối'}
                  </button>
                ))}
              </div>

              <div className="text-xs text-slate-500">
                Tổng số yêu cầu: <strong>{requests.length}</strong>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
              {loadingRequests ? (
                <div className="py-16 text-center text-slate-500 text-sm">
                  Đang nạp danh sách yêu cầu thẩm định...
                </div>
              ) : requests.length === 0 ? (
                <div className="py-16 text-center text-slate-400 text-sm">
                  Hiện không có yêu cầu bổ sung lý lịch nào cần thẩm tra.
                </div>
              ) : (
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-3 pl-5 pr-2 w-12 text-center">STT</th>
                      <th className="py-3 px-4">Cán Bộ Đề Nghị</th>
                      <th className="py-3 px-4">Đơn Vị Trực Thuộc</th>
                      <th className="py-3 px-4">Mục Bổ Sung / Thay Đổi</th>
                      <th className="py-3 px-4">Ngày Gửi</th>
                      <th className="py-3 px-4 text-center">Trạng Thái</th>
                      <th className="py-3 pl-4 pr-5 text-right">Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {requests.map((req, idx) => (
                      <tr key={req.requestId || idx} className="hover:bg-slate-50/70 transition">
                        <td className="py-3.5 pl-5 pr-2 text-center text-xs text-slate-400 font-medium">
                          {idx + 1}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-900">
                          {req.requesterName || 'Cán bộ'}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-700">
                          {req.unitName || 'Khoa / Đơn vị'}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600 max-w-[260px] truncate">
                          {req.requestedContent || req.note || 'Cập nhật bằng cấp, văn bằng chứng chỉ mới'}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-500">
                          {req.createdAt ? new Date(req.createdAt).toLocaleDateString('vi-VN') : 'Mới gửi'}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          {req.requestStatus === 'PENDING' ? (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                              Chờ thẩm tra
                            </span>
                          ) : req.requestStatus === 'APPROVED' ? (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              Đã duyệt
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                              Từ chối
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 pl-4 pr-5 text-right">
                          {req.requestStatus === 'PENDING' && (
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleOpenReview(req, 'APPROVED')}
                                className="px-2.5 py-1 rounded bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 transition"
                              >
                                Thẩm tra Duyệt
                              </button>
                              <button
                                onClick={() => handleOpenReview(req, 'REJECTED')}
                                className="px-2.5 py-1 rounded border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50 transition"
                              >
                                Từ chối
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: THEO DÕI DIỄN BIẾN LƯƠNG & BỔ NHIỆM */}
        {activeTab === 'SALARY' && (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
              <h3 className="text-sm font-bold text-slate-900">
                Bảng Theo Dõi Ngạch Bậc & Kế Hoạch Nâng Lương Định Kỳ (NĐ 204/2004/NĐ-CP)
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Chuyên viên TCCB theo dõi thời hạn nâng bậc lương thường xuyên (3 năm đối với ngạch Giảng viên, Chuyên viên) để lập hội đồng nâng bậc lương.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3 pl-5 pr-2 w-12 text-center">STT</th>
                    <th className="py-3 px-4">Cán Bộ Viên Chức</th>
                    <th className="py-3 px-4">Đơn Vị</th>
                    <th className="py-3 px-4">Ngạch Hiện Tại</th>
                    <th className="py-3 px-4">Mã Ngạch</th>
                    <th className="py-3 px-4 text-center">Học Vị</th>
                    <th className="py-3 px-4 text-center">Năm Tuyển Dụng</th>
                    <th className="py-3 px-4 text-center">Trạng Thái Lương</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {employees.slice(0, 10).map((emp, idx) => (
                    <tr key={emp.employeeId || idx} className="hover:bg-slate-50/70 transition">
                      <td className="py-3.5 pl-5 pr-2 text-center text-xs text-slate-400 font-medium">
                        {idx + 1}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-900">
                        {emp.birthName}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-700">
                        {emp.unitName || `Đơn vị ${emp.unitId}`}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium text-slate-800">
                        {emp.civilServiceRank || 'Giảng viên (hạng III)'}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-teal-800">
                        {emp.rankCode || 'V.07.01.03'}
                      </td>
                      <td className="py-3.5 px-4 text-center text-xs text-slate-700">
                        {emp.highestQualification || 'Thạc sĩ'}
                      </td>
                      <td className="py-3.5 px-4 text-center text-xs text-slate-600">
                        {emp.recruitmentDate ? new Date(emp.recruitmentDate).getFullYear() : '2018'}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                          Đang hưởng bậc chuẩn
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* MODAL THẨM TRA DUYỆT YÊU CẦU */}
      {reviewModalOpen && selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-2xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">
                {reviewAction === 'APPROVED' ? 'Thẩm Tra Phê Duyệt Hồ Sơ' : 'Từ Chối Đề Nghị Bổ Sung'}
              </h3>
              <button onClick={() => setReviewModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs text-slate-700">
              <p>Cán bộ đề nghị: <strong className="text-slate-900">{selectedRequest.requesterName}</strong></p>
              <p>Đơn vị: <strong>{selectedRequest.unitName}</strong></p>
              <p>Nội dung bổ sung: <span className="italic text-slate-600">{selectedRequest.requestedContent || selectedRequest.note || 'Cập nhật lý lịch'}</span></p>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Ý kiến thẩm tra của Chuyên viên TCCB:
                </label>
                <textarea
                  rows={3}
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder="Ghi rõ kết quả đối chiếu hồ sơ gốc..."
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 focus:outline-none focus:border-teal-500"
                />
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={submittingReview}
                onClick={handleConfirmReview}
                className={`px-4 py-2 rounded-xl text-xs font-semibold text-white transition ${
                  reviewAction === 'APPROVED' ? 'bg-teal-600 hover:bg-teal-700' : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {submittingReview ? 'Đang lưu...' : reviewAction === 'APPROVED' ? 'Xác nhận Phê Duyệt' : 'Xác nhận Từ Chối'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
