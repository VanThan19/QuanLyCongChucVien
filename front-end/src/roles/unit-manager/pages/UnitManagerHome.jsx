import { useState, useEffect, useMemo, useCallback } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import {
  Building2, Users, Shield, Plus, Search,
  Filter, Eye, Edit3, Trash2, X, CheckCircle2, GraduationCap,
  RefreshCw, ChevronLeft, ChevronRight, IdCard, AlertCircle,
  Award, Check, User, Mail, Phone, FileSpreadsheet,
  FileCheck, Clock, XCircle, ArrowRight, MessageSquare, AlertTriangle, Sparkles
} from 'lucide-react';
import { useAuth } from '@/shared/auth/useAuth';
// PageHeader đã được MasterLayout đảm nhiệm
import StaffRecordModal from '../components/StaffRecordModal';
import UnitEvaluationTab from '../components/UnitEvaluationTab';
import UnitAiReportTab from '../components/UnitAiReportTab';
import {
  fetchUnitEmployees,
  fetchUnitInfo,
  createUnitEmployee,
  updateUnitEmployee,
  deleteUnitEmployee,
  fetchUnitRequests,
  reviewUnitRequest,
} from '../api/unitEmployeeApi';

// Avatar chữ cái với màu pastel công vụ thanh lịch
const getAvatarColor = (gender = 'Nam', name = '') => {
  if (gender === 'Nữ') {
    return 'bg-rose-50 text-rose-700 border-rose-200';
  }
  const code = (name.charCodeAt(0) || 0) % 3;
  if (code === 0) return 'bg-blue-50 text-blue-700 border-blue-200';
  if (code === 1) return 'bg-teal-50 text-teal-700 border-teal-200';
  return 'bg-indigo-50 text-indigo-700 border-indigo-200';
};

const getInitials = (fullName = '') => {
  if (!fullName) return 'CB';
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase();
};

export default function UnitManagerHome() {
  const { token, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Tab chính: 'STAFF' (Danh sách cán bộ), 'EVALUATION', 'REQUESTS', 'AI_REPORT'
  const [activeTab, setActiveTab] = useState('STAFF');

  const handleTabChange = (tabKey, hashKey) => {
    setActiveTab(tabKey);
    navigate(`/unit-manager${hashKey}`, { replace: true });
  };

  useEffect(() => {
    const hash = location.hash;
    if (hash === '#evaluations' || hash === '#evaluation') setActiveTab('EVALUATION');
    else if (hash === '#requests') setActiveTab('REQUESTS');
    else if (hash === '#ai-report' || hash === '#ai') setActiveTab('AI_REPORT');
    else if (hash === '#staff' || !hash) setActiveTab('STAFF');
  }, [location.hash]);

  // State đơn vị & dữ liệu cán bộ
  const [unitInfo, setUnitInfo] = useState(null);
  const [rawEmployees, setRawEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Phân trang & Tìm kiếm & Số bản ghi
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [keyword, setKeyword] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [quickFilter, setQuickFilter] = useState('ALL'); // ALL, GIANG_VIEN, CHUYEN_VIEN, NU, NAM, DANG_VIEN

  // State Quản lý Yêu Cầu Cập Nhật Hồ Sơ
  const [unitRequests, setUnitRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [requestStatusFilter, setRequestStatusFilter] = useState('ALL'); // ALL, PENDING, APPROVED, REJECTED
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [reviewAction, setReviewAction] = useState('APPROVED'); // APPROVED hoặc REJECTED
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // State Modal Cán Bộ
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [formData, setFormData] = useState({
    employeeCode: '',
    birthName: '',
    gender: 'Nam',
    dateOfBirth: '',
    identityNumber: '',
    currentPosition: 'Giảng viên',
    civilServiceRank: 'Giảng viên (hạng III)',
    highestQualification: 'Thạc sĩ',
    mainDuty: '',
    recruitmentDate: '',
    partyJoinDate: '',
    profileStatus: 'APPROVED'
  });
  const [submitting, setSubmitting] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  // Hiển thị thông báo Toast
  const showToast = useCallback((message, type = 'success') => {
    setToastMessage({ message, type });
    setTimeout(() => setToastMessage(null), 3500);
  }, []);

  // Tải thông tin đơn vị (chỉ chạy khi user hoặc token thay đổi)
  useEffect(() => {
    const effectiveUnitId = user?.unitId || 1;
    let isMounted = true;

    fetchUnitInfo(effectiveUnitId, token)
      .then((data) => {
        if (isMounted && data) {
          setUnitInfo(data);
        }
      })
      .catch((err) => {
        console.warn('Lỗi khi nạp thông tin đơn vị, dùng dữ liệu mặc định:', err);
        if (isMounted) {
          setUnitInfo({
            unitId: effectiveUnitId,
            unitCode: `DV${String(effectiveUnitId).padStart(2, '0')}`,
            unitName: user?.unitName || `Đơn Vị ${effectiveUnitId}`,
            description: 'Quản lý danh sách, hồ sơ trích ngang, bổ nhiệm và theo dõi cán bộ viên chức thuộc đơn vị.'
          });
        }
      });

    return () => {
      isMounted = false;
    };
  }, [user?.unitId, user?.unitName, token]);

  // Tải dữ liệu cán bộ của đơn vị
  const loadData = useCallback(async (targetPage = page, targetSize = size, search = keyword, status = statusFilter) => {
    try {
      setLoading(true);
      setError(null);

      const empPage = await fetchUnitEmployees(
        { page: targetPage, size: targetSize, keyword: search, profileStatus: status },
        token
      );

      if (empPage) {
        setRawEmployees(empPage.content || []);
        const total = empPage.page?.totalElements ?? empPage.totalElements ?? (empPage.content?.length || 0);
        setTotalElements(total);
        const pages = empPage.totalPages ?? empPage.page?.totalPages ?? Math.max(1, Math.ceil(total / targetSize));
        setTotalPages(pages);
      }
    } catch (err) {
      console.error('Lỗi khi tải dữ liệu đơn vị:', err);
      setError(err?.message || 'Không thể nạp dữ liệu cán bộ của đơn vị. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }, [page, size, keyword, statusFilter, token]);

  // Tải danh sách yêu cầu cập nhật hồ sơ
  const loadRequests = useCallback(async () => {
    try {
      setLoadingRequests(true);
      const reqList = await fetchUnitRequests({}, token);
      setUnitRequests(Array.isArray(reqList) ? reqList : []);
    } catch (err) {
      console.error('Lỗi khi nạp yêu cầu cập nhật hồ sơ:', err);
    } finally {
      setLoadingRequests(false);
    }
  }, [token]);

  // Kích hoạt nạp dữ liệu danh sách khi thay đổi bộ lọc hoặc phân trang
  useEffect(() => {
    loadData(page, size, keyword, statusFilter);
  }, [page, size, keyword, statusFilter, loadData]);

  // Kích hoạt nạp yêu cầu cập nhật hồ sơ 1 lần hoặc khi chuyển tab sang REQUESTS
  useEffect(() => {
    if (activeTab === 'REQUESTS' || activeTab === 'STAFF') {
      loadRequests();
    }
  }, [activeTab, loadRequests]);

  // Số lượng yêu cầu đang chờ duyệt (Pending)
  const pendingRequestsCount = useMemo(() => {
    return unitRequests.filter(r => r.requestStatus === 'PENDING').length;
  }, [unitRequests]);

  // Chuẩn hóa danh sách cán bộ
  const employees = useMemo(() => {
    return rawEmployees.map((e, index) => {
      const fullName = e.birthName || e.fullName || 'Cán bộ';
      const staffCode = e.employeeCode || e.staffCode || `CB${String(index + 1).padStart(3, '0')}`;
      const isParty = !!e.partyJoinDate || !!e.isPartyMember;
      const position = e.currentPosition || e.position || 'Cán bộ';
      const rank = e.civilServiceRank || e.civilServantRank || 'Giảng viên (hạng III)';
      const education = e.highestQualification || e.educationLevel || 'Thạc sĩ';
      const specialization = e.mainDuty || e.specialization || 'Chuyên môn đào tạo';
      const idCard = e.identityNumber || e.idCardNumber || '---';

      return {
        id: e.employeeId || e.profileId || index,
        employeeId: e.employeeId || e.profileId,
        raw: e,
        staffCode,
        fullName,
        gender: e.gender || 'Nam',
        dateOfBirth: e.dateOfBirth,
        idCard,
        position,
        rank,
        education,
        specialization,
        isPartyMember: isParty,
        status: e.profileStatus || 'APPROVED'
      };
    });
  }, [rawEmployees]);

  // Lọc yêu cầu cập nhật theo status
  const filteredRequests = useMemo(() => {
    if (requestStatusFilter === 'ALL') return unitRequests;
    return unitRequests.filter(r => r.requestStatus === requestStatusFilter);
  }, [unitRequests, requestStatusFilter]);

  // Helper parse changes json
  const parseChanges = (jsonString) => {
    if (!jsonString) return null;
    try {
      const parsed = typeof jsonString === 'object' ? jsonString : JSON.parse(jsonString);
      return {
        field: parsed.field || 'Thông tin chung',
        currentValue: parsed.currentValue || '---',
        requestedValue: parsed.requestedValue || '---'
      };
    } catch {
      return { field: 'Nội dung cập nhật', currentValue: '---', requestedValue: jsonString };
    }
  };

  // Mở modal duyệt / từ chối yêu cầu
  const handleOpenReviewModal = (req, action) => {
    setSelectedRequest(req);
    setReviewAction(action);
    setReviewComment(action === 'APPROVED' ? 'Đã thẩm định và xác nhận cập nhật vào lý lịch viên chức.' : '');
    setReviewModalOpen(true);
  };

  // Gửi duyệt / từ chối
  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!selectedRequest) return;
    if (reviewAction === 'REJECTED' && !reviewComment.trim()) {
      showToast('Vui lòng nêu rõ lý do từ chối để thông báo cho cán bộ', 'error');
      return;
    }

    try {
      setSubmittingReview(true);
      await reviewUnitRequest(
        selectedRequest.requestId,
        { status: reviewAction, reviewComment: reviewComment.trim() },
        token
      );

      showToast(
        reviewAction === 'APPROVED'
          ? `Đã phê duyệt yêu cầu của cán bộ "${selectedRequest.requesterName || 'viên chức'}"!`
          : `Đã từ chối yêu cầu thành công!`
      );

      setReviewModalOpen(false);
      loadRequests();
      loadData(page, size, keyword, statusFilter);
    } catch (err) {
      showToast(err?.message || 'Có lỗi xảy ra khi xử lý yêu cầu', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  // Handle Search submit
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setKeyword(searchInput.trim());
    setPage(0);
  };

  // Filter client-side cho Quick Filter Chips
  const filteredEmployees = useMemo(() => {
    if (quickFilter === 'ALL') return employees;
    if (quickFilter === 'GIANG_VIEN') {
      return employees.filter(e => e.position.toLowerCase().includes('giảng viên'));
    }
    if (quickFilter === 'CHUYEN_VIEN') {
      return employees.filter(e => e.position.toLowerCase().includes('chuyên viên'));
    }
    if (quickFilter === 'NU') {
      return employees.filter(e => e.gender === 'Nữ');
    }
    if (quickFilter === 'NAM') {
      return employees.filter(e => e.gender === 'Nam');
    }
    if (quickFilter === 'DANG_VIEN') {
      return employees.filter(e => e.isPartyMember);
    }
    return employees;
  }, [employees, quickFilter]);

  // Thống kê nhanh từ danh sách
  const stats = useMemo(() => {
    const total = totalElements || employees.length;
    const femaleCount = employees.filter(e => e.gender === 'Nữ').length;
    const masterDoctorCount = employees.filter(e => 
      e.education.includes('Thạc sĩ') || 
      e.education.includes('Tiến sĩ') ||
      e.position.includes('Trưởng') ||
      e.position.includes('Phó')
    ).length;
    
    return {
      total,
      femalePercent: total > 0 ? Math.round((femaleCount / (employees.length || 1)) * 100) : 50,
      highDegreePercent: total > 0 ? Math.round((masterDoctorCount / (employees.length || 1)) * 100) : 70,
    };
  }, [employees, totalElements]);

  // Mở modal thêm mới
  const handleOpenCreateModal = () => {
    setIsCreating(true);
    const unitPrefix = String(user?.unitId || unitInfo?.unitId || 1).padStart(2, '0');
    setFormData({
      employeeCode: `CB${unitPrefix}${Math.floor(100 + Math.random() * 900)}`,
      birthName: '',
      gender: 'Nam',
      dateOfBirth: '1990-01-01',
      identityNumber: '0380' + Math.floor(10000000 + Math.random() * 90000000),
      currentPosition: 'Giảng viên',
      civilServiceRank: 'Giảng viên (hạng III)',
      highestQualification: 'Thạc sĩ',
      mainDuty: 'Giảng dạy và Nghiên cứu khoa học',
      recruitmentDate: new Date().toISOString().split('T')[0],
      partyJoinDate: '',
      profileStatus: 'APPROVED'
    });
    setEditModalOpen(true);
  };

  // Mở modal sửa
  const handleOpenEditModal = (staff) => {
    setIsCreating(false);
    setSelectedStaff(staff);
    const raw = staff.raw || {};
    setFormData({
      employeeCode: staff.staffCode || '',
      birthName: staff.fullName || '',
      gender: staff.gender || 'Nam',
      dateOfBirth: staff.dateOfBirth || '',
      identityNumber: staff.idCard || '',
      currentPosition: staff.position || '',
      civilServiceRank: staff.rank || '',
      highestQualification: staff.education || '',
      mainDuty: staff.specialization || '',
      recruitmentDate: raw.recruitmentDate || '',
      partyJoinDate: raw.partyJoinDate || (staff.isPartyMember ? '2020-01-01' : ''),
      profileStatus: raw.profileStatus || 'APPROVED'
    });
    setEditModalOpen(true);
  };

  // Mở modal xem chi tiết Thẻ Hồ Sơ
  const handleViewDetail = (staff) => {
    setSelectedStaff(staff);
    setDetailModalOpen(true);
  };

  // Submit Lưu cán bộ
  const handleSaveSubmit = async (e) => {
    e.preventDefault();
    if (!formData.birthName.trim()) {
      showToast('Họ và tên không được để trống', 'error');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        ...formData,
        unitId: user?.unitId || unitInfo?.unitId || 1,
      };

      if (isCreating) {
        await createUnitEmployee(payload, token);
        showToast('Thêm mới cán bộ vào đơn vị thành công!');
      } else {
        await updateUnitEmployee(selectedStaff.id, payload, token);
        showToast('Cập nhật thông tin cán bộ thành công!');
      }

      setEditModalOpen(false);
      loadData(page, size, keyword, statusFilter);
    } catch (err) {
      showToast(err?.message || 'Có lỗi xảy ra khi lưu thông tin cán bộ', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // Xóa cán bộ
  const handleDeleteStaff = async (staff) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa cán bộ "${staff.fullName}" (${staff.staffCode}) khỏi đơn vị?`)) {
      return;
    }
    try {
      await deleteUnitEmployee(staff.id, token);
      showToast(`Đã xóa hồ sơ cán bộ ${staff.fullName} thành công!`);
      loadData(page, size, keyword, statusFilter);
    } catch (err) {
      showToast(err?.message || 'Không thể xóa cán bộ này', 'error');
    }
  };

  // Xuất danh sách dạng CSV/Excel
  const handleExportList = () => {
    if (!employees || employees.length === 0) {
      showToast('Không có dữ liệu để xuất', 'error');
      return;
    }
    const headers = ['STT', 'Mã CB', 'Họ và tên', 'Giới tính', 'Ngày sinh', 'Chức vụ', 'Ngạch', 'Trình độ', 'CCCD'];
    const rows = employees.map((emp, idx) => [
      idx + 1,
      emp.staffCode,
      `"${emp.fullName}"`,
      emp.gender,
      emp.dateOfBirth || '',
      `"${emp.position}"`,
      `"${emp.rank}"`,
      `"${emp.education}"`,
      `'${emp.idCard}'`
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Danh_sach_can_bo_${unitInfo?.unitCode || 'DonVi'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Đã xuất danh sách cán bộ thành công!');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-16 font-sans text-slate-800 antialiased">
      {/* Toast Alert */}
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

      {/* Main Container - Tinh gọn, sát đỉnh, loại bỏ khoảng trắng trống */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-4 sm:pt-5 space-y-4">

        {/* ==================== 1. COMPACT GOV HEADER: TÊN ĐƠN VỊ + CHỈ SỐ NHANH + NÚT TÁC VỤ ==================== */}
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-2xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Trái: Thông tin Đơn vị & Dải chỉ số inline */}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 rounded bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-700 border border-blue-200">
                  <Building2 className="h-3.5 w-3.5" />
                  <span>{unitInfo?.unitCode || `DV${String(user?.unitId || 1).padStart(2, '0')}`}</span>
                </span>
                <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight truncate">
                  {unitInfo?.unitName || user?.unitName || 'Khoa / Đơn Vị Quản Lý'}
                </h1>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Phân cấp trực thuộc
                </span>
              </div>

              {/* Dải thống kê cô đọng 1 hàng - Không tốn chiều cao */}
              <div className="flex items-center gap-3 sm:gap-5 mt-2 text-xs text-slate-600 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-blue-600" />
                  <span>Tổng: <strong className="text-slate-900 font-bold">{totalElements}</strong> cán bộ</span>
                </div>
                <span className="text-slate-300 hidden sm:inline">•</span>
                <div className="flex items-center gap-1.5">
                  <GraduationCap className="w-3.5 h-3.5 text-purple-600" />
                  <span>Sau ĐH: <strong className="text-slate-900 font-bold">{stats.highDegreePercent}%</strong></span>
                </div>
                <span className="text-slate-300 hidden sm:inline">•</span>
                <div className="flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-rose-600" />
                  <span>Nữ: <strong className="text-slate-900 font-bold">{stats.femalePercent}%</strong></span>
                </div>
                {pendingRequestsCount > 0 && (
                  <>
                    <span className="text-slate-300 hidden sm:inline">•</span>
                    <button
                      onClick={() => handleTabChange('REQUESTS', '#requests')}
                      className="flex items-center gap-1.5 text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-200 hover:bg-amber-100 transition"
                    >
                      <Clock className="w-3.5 h-3.5 text-amber-600" />
                      <span>{pendingRequestsCount} yêu cầu chờ duyệt →</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Phải: Nút hành động nhanh (Thêm Cán Bộ, Xuất Excel, Làm mới) */}
            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              {activeTab === 'STAFF' && (
                <>
                  <button
                    onClick={handleOpenCreateModal}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white shadow-2xs hover:bg-blue-700 transition"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Thêm Cán Bộ</span>
                  </button>

                  <button
                    onClick={handleExportList}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
                  >
                    <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                    <span>Xuất Excel</span>
                  </button>
                </>
              )}

              <button
                onClick={() => {
                  loadData(page, size, keyword, statusFilter);
                  loadRequests();
                }}
                title="Làm mới dữ liệu"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 transition"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${(loading || loadingRequests) ? 'animate-spin text-blue-600' : ''}`} />
                <span className="hidden sm:inline">Làm mới</span>
              </button>
            </div>
          </div>
        </div>

        {/* ==================== 2. SUB-TAB ĐỒNG BỘ 100% VỚI SIDEBAR (TINH GỌN, CHUẨN GOV) ==================== */}
        <div className="flex items-center border-b border-slate-200 overflow-x-auto scrollbar-none gap-6 text-sm">
          <button
            onClick={() => handleTabChange('STAFF', '#staff')}
            className={`flex items-center gap-2 py-2.5 font-semibold border-b-2 transition -mb-px whitespace-nowrap ${
              activeTab === 'STAFF'
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Danh Sách Cán Bộ ({totalElements})</span>
          </button>

          <button
            onClick={() => handleTabChange('EVALUATION', '#evaluations')}
            className={`flex items-center gap-2 py-2.5 font-semibold border-b-2 transition -mb-px whitespace-nowrap ${
              activeTab === 'EVALUATION'
                ? 'border-purple-600 text-purple-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>Đánh Giá Thi Đua (NĐ 90)</span>
          </button>

          <button
            onClick={() => handleTabChange('REQUESTS', '#requests')}
            className={`flex items-center gap-2 py-2.5 font-semibold border-b-2 transition -mb-px whitespace-nowrap ${
              activeTab === 'REQUESTS'
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileCheck className="w-4 h-4" />
            <span>Xét Duyệt Bổ Sung Lý Lịch</span>
            {pendingRequestsCount > 0 && (
              <span className={`px-1.5 py-0.2 rounded-full text-xs font-bold ${
                activeTab === 'REQUESTS' ? 'bg-blue-100 text-blue-800' : 'bg-rose-500 text-white'
              }`}>
                {pendingRequestsCount}
              </span>
            )}
          </button>

          <button
            onClick={() => handleTabChange('AI_REPORT', '#ai-report')}
            className={`flex items-center gap-2 py-2.5 font-semibold border-b-2 transition -mb-px whitespace-nowrap ${
              activeTab === 'AI_REPORT'
                ? 'border-indigo-600 text-indigo-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Sparkles className="w-4 h-4 text-purple-500" />
            <span>Trợ Lý AI & Báo Cáo</span>
          </button>
        </div>

        {/* ==================== 5. TAB 1: DANH SÁCH CÁN BỘ VIÊN CHỨC ==================== */}
        {activeTab === 'STAFF' && (
          <div className="space-y-4">
            {/* Toolbar Tìm kiếm & Lọc nhanh */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
              <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                <form onSubmit={handleSearchSubmit} className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Tìm kiếm theo họ tên, mã CB (CB01...), CCCD..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/40 pl-10 pr-24 py-2 text-sm text-slate-800 transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/10"
                  />
                  <button
                    type="submit"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg bg-slate-800 px-3 py-1 text-xs font-semibold text-white hover:bg-slate-900 transition"
                  >
                    Tìm kiếm
                  </button>
                </form>

                {/* Chọn số dòng hiển thị */}
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <span>Hiển thị:</span>
                    <select
                      value={size}
                      onChange={(e) => {
                        const newSize = Number(e.target.value);
                        setSize(newSize);
                        setPage(0);
                        loadData(0, newSize, keyword, statusFilter);
                      }}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-500"
                    >
                      <option value={10}>10 cán bộ/trang</option>
                      <option value={25}>25 cán bộ/trang</option>
                      <option value={50}>50 cán bộ/trang</option>
                      <option value={100}>100 cán bộ/trang</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Lọc nhanh theo ngạch / giới tính / đảng viên */}
              <div className="flex items-center gap-1.5 overflow-x-auto pt-1 border-t border-slate-100 scrollbar-none">
                <span className="text-xs font-medium text-slate-400 flex items-center gap-1 shrink-0 mr-1">
                  <Filter className="h-3 w-3" /> Lọc nhanh:
                </span>
                {[
                  { id: 'ALL', label: 'Tất cả' },
                  { id: 'GIANG_VIEN', label: 'Giảng viên' },
                  { id: 'CHUYEN_VIEN', label: 'Chuyên viên' },
                  { id: 'NU', label: 'Cán bộ Nữ' },
                  { id: 'NAM', label: 'Cán bộ Nam' },
                  { id: 'DANG_VIEN', label: 'Đảng viên' }
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setQuickFilter(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition shrink-0 ${
                      quickFilter === tab.id
                        ? 'bg-blue-600 text-white shadow-xs font-semibold'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Bảng Cán Bộ */}
            <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
              {loading ? (
                <div className="py-20 text-center">
                  <div className="inline-flex h-8 w-8 animate-spin items-center justify-center rounded-full border-2 border-blue-200 border-t-blue-600 mb-3" />
                  <p className="text-xs font-medium text-slate-500">Đang tải danh sách cán bộ viên chức...</p>
                </div>
              ) : error ? (
                <div className="p-10 text-center">
                  <AlertCircle className="mx-auto h-10 w-10 text-rose-500 mb-2" />
                  <p className="text-sm font-semibold text-slate-800">{error}</p>
                  <button
                    onClick={() => loadData(0, size)}
                    className="mt-3 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow hover:bg-blue-700"
                  >
                    Thử lại
                  </button>
                </div>
              ) : filteredEmployees.length === 0 ? (
                <div className="py-16 text-center">
                  <Users className="mx-auto h-10 w-10 text-slate-300 mb-2" />
                  <h3 className="text-sm font-semibold text-slate-700">Không tìm thấy cán bộ phù hợp</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Vui lòng thay đổi bộ lọc hoặc từ khóa tìm kiếm.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <th className="py-3 pl-5 pr-2 w-12 text-center">STT</th>
                        <th className="py-3 px-4 min-w-[220px]">Cán Bộ / Nhân Sự</th>
                        <th className="py-3 px-4 min-w-[180px]">Chức Vụ & Ngạch</th>
                        <th className="py-3 px-4 min-w-[180px]">Học Vị & Chuyên Ngành</th>
                        <th className="py-3 px-4 min-w-[130px]">CCCD Định Danh</th>
                        <th className="py-3 px-4 text-center">Trạng Thái</th>
                        <th className="py-3 pl-4 pr-5 text-right">Thao Tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {filteredEmployees.map((staff, idx) => {
                        const stt = page * size + idx + 1;
                        const avatarStyle = getAvatarColor(staff.gender, staff.fullName);
                        const initials = getInitials(staff.fullName);

                        return (
                          <tr
                            key={staff.id || staff.staffCode || idx}
                            className="transition hover:bg-slate-50/70"
                          >
                            <td className="py-3.5 pl-5 pr-2 text-center text-xs font-medium text-slate-400">
                              {stt}
                            </td>

                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-3">
                                <div className={`h-9 w-9 shrink-0 rounded-lg flex items-center justify-center font-bold text-xs border ${avatarStyle}`}>
                                  {initials}
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2">
                                    <button
                                      onClick={() => handleViewDetail(staff)}
                                      className="font-semibold text-slate-900 hover:text-blue-600 transition truncate text-sm"
                                    >
                                      {staff.fullName}
                                    </button>
                                    {staff.isPartyMember && (
                                      <span className="rounded bg-rose-50 px-1.5 py-0.2 text-[10px] font-bold text-rose-600 border border-rose-200" title="Đảng viên">
                                        ★ Đảng viên
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                                    <span className="font-mono text-blue-700 font-medium">{staff.staffCode}</span>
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
                              <p className="font-medium text-slate-800 text-xs sm:text-sm">{staff.position}</p>
                              <span className="inline-block mt-0.5 text-xs text-slate-500">
                                {staff.rank}
                              </span>
                            </td>

                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-1.5">
                                <GraduationCap className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                <span className="font-medium text-slate-800 text-xs sm:text-sm">{staff.education}</span>
                              </div>
                              <p className="text-xs text-slate-500 truncate mt-0.5 max-w-[200px]" title={staff.specialization}>
                                {staff.specialization}
                              </p>
                            </td>

                            <td className="py-3.5 px-4 font-mono text-xs text-slate-600">
                              <span className="rounded bg-slate-50 px-2 py-0.5 border border-slate-200">
                                {staff.idCard}
                              </span>
                            </td>

                            <td className="py-3.5 px-4 text-center">
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 border border-emerald-200">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                Đã phê duyệt
                              </span>
                            </td>

                            <td className="py-3.5 pl-4 pr-5 text-right">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  onClick={() => handleViewDetail(staff)}
                                  title="Xem chi tiết hồ sơ"
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-blue-50 hover:text-blue-600 transition"
                                >
                                  <Eye className="h-4 w-4" />
                                </button>
                                <button
                                  onClick={() => handleOpenEditModal(staff)}
                                  title="Chỉnh sửa thông tin"
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-amber-50 hover:text-amber-600 transition"
                                >
                                  <Edit3 className="h-4 w-4" />
                                </button>
                                <button
                                  onClick={() => handleDeleteStaff(staff)}
                                  title="Xóa cán bộ"
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Phân trang */}
              <div className="flex flex-col sm:flex-row items-center justify-between border-t border-slate-200 bg-slate-50/50 px-5 py-3.5 gap-3">
                <div className="text-xs text-slate-500">
                  Hiển thị <span className="font-semibold text-slate-700">{employees.length > 0 ? page * size + 1 : 0}</span> -{' '}
                  <span className="font-semibold text-slate-700">{Math.min((page + 1) * size, totalElements)}</span> trong tổng số{' '}
                  <span className="font-semibold text-slate-700">{totalElements}</span> cán bộ
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setPage(p => Math.max(0, p - 1))}
                    disabled={page === 0}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 shadow-xs hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Trước</span>
                  </button>

                  <span className="px-2 text-xs font-semibold text-slate-700">
                    {page + 1} / {totalPages || 1}
                  </span>

                  <button
                    onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                    disabled={page >= totalPages - 1}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 shadow-xs hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none"
                  >
                    <span>Sau</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== 6. TAB 2: XÉT DUYỆT YÊU CẦU CẬP NHẬT HỒ SƠ ==================== */}
        {activeTab === 'REQUESTS' && (
          <div className="space-y-4">
            {/* Filter toolbar của Requests */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mr-1">Trạng thái:</span>
                {[
                  { id: 'ALL', label: `Tất cả (${unitRequests.length})` },
                  { id: 'PENDING', label: `Chờ duyệt (${pendingRequestsCount})`, highlight: pendingRequestsCount > 0 },
                  { id: 'APPROVED', label: 'Đã duyệt' },
                  { id: 'REJECTED', label: 'Đã từ chối' }
                ].map(item => (
                  <button
                    key={item.id}
                    onClick={() => setRequestStatusFilter(item.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                      requestStatusFilter === item.id
                        ? 'bg-blue-600 text-white shadow-xs font-semibold'
                        : item.highlight
                        ? 'bg-amber-100 text-amber-800 font-bold border border-amber-300'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <span className="text-xs text-slate-500">
                Thẩm quyền: <span className="font-semibold text-slate-700">Trưởng đơn vị xác nhận bước 1</span>
              </span>
            </div>

            {/* Bảng Danh Sách Yêu Cầu */}
            <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
              {loadingRequests ? (
                <div className="py-20 text-center">
                  <div className="inline-flex h-8 w-8 animate-spin items-center justify-center rounded-full border-2 border-blue-200 border-t-blue-600 mb-3" />
                  <p className="text-xs font-medium text-slate-500">Đang kiểm tra danh sách yêu cầu cập nhật hồ sơ...</p>
                </div>
              ) : filteredRequests.length === 0 ? (
                <div className="py-16 text-center">
                  <FileCheck className="mx-auto h-12 w-12 text-slate-300 mb-2" />
                  <h3 className="text-sm font-semibold text-slate-700">Không có yêu cầu nào cần xử lý</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Hiện tại không có đề nghị cập nhật hồ sơ nào trong đơn vị phù hợp với bộ lọc.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <th className="py-3 pl-5 pr-2 w-16 text-center">Mã YC</th>
                        <th className="py-3 px-4 min-w-[180px]">Cán Bộ Đề Nghị</th>
                        <th className="py-3 px-4 min-w-[240px]">Nội Dung / Tiêu Đề Đề Xuất</th>
                        <th className="py-3 px-4 min-w-[260px]">Đối Chiếu Thay Đổi (Cũ → Mới)</th>
                        <th className="py-3 px-4 min-w-[120px] text-center">Trạng Thái</th>
                        <th className="py-3 pl-4 pr-5 text-right min-w-[160px]">Thẩm Quyền Xử Lý</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {filteredRequests.map((req) => {
                        const changes = parseChanges(req.requestedChanges);
                        const isPending = req.requestStatus === 'PENDING';
                        const isApproved = req.requestStatus === 'APPROVED';
                        const isRejected = req.requestStatus === 'REJECTED';

                        return (
                          <tr key={req.requestId} className="transition hover:bg-slate-50/70">
                            {/* Mã Yêu Cầu */}
                            <td className="py-4 pl-5 pr-2 text-center text-xs font-mono font-bold text-slate-500">
                              #{req.requestId}
                            </td>

                            {/* Cán Bộ Đề Nghị */}
                            <td className="py-4 px-4">
                              <p className="font-bold text-slate-900 text-sm">
                                {req.requesterName || `Cán bộ mã CB${String(req.employeeId || '').padStart(3, '0')}`}
                              </p>
                              <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-0.5">
                                <Clock className="h-3 w-3" />
                                <span>{req.createdAt ? new Date(req.createdAt).toLocaleString('vi-VN') : '---'}</span>
                              </div>
                            </td>

                            {/* Tiêu đề & Giải trình */}
                            <td className="py-4 px-4">
                              <p className="font-semibold text-slate-800 text-sm">{req.requestTitle || 'Đề nghị bổ sung thông tin'}</p>
                              {req.requestDescription && (
                                <p className="text-xs text-slate-500 mt-1 italic line-clamp-2 bg-slate-50 p-2 rounded-lg border border-slate-100">
                                  "{req.requestDescription}"
                                </p>
                              )}
                            </td>

                            {/* Visual Diff: Cũ vs Mới */}
                            <td className="py-4 px-4">
                              {changes ? (
                                <div className="space-y-1.5 text-xs">
                                  <span className="font-semibold text-blue-700 block text-[11px] uppercase tracking-wide">
                                    Mục: {changes.field}
                                  </span>
                                  <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-lg border border-slate-200/70">
                                    <div className="flex-1 min-w-0">
                                      <span className="text-[10px] text-slate-400 uppercase block font-medium">Hiện tại</span>
                                      <span className="line-through text-slate-500 font-medium truncate block">
                                        {changes.currentValue}
                                      </span>
                                    </div>
                                    <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                    <div className="flex-1 min-w-0">
                                      <span className="text-[10px] text-emerald-600 uppercase block font-bold">Đề xuất mới</span>
                                      <span className="text-emerald-700 font-bold truncate block">
                                        {changes.requestedValue}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              ) : (
                                <span className="text-xs text-slate-400">---</span>
                              )}
                            </td>

                            {/* Trạng thái */}
                            <td className="py-4 px-4 text-center">
                              {isPending ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700 border border-amber-200">
                                  <Clock className="h-3.5 w-3.5" /> Chờ duyệt
                                </span>
                              ) : isApproved ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 border border-emerald-200">
                                  <Check className="h-3.5 w-3.5" /> Đã duyệt
                                </span>
                              ) : isRejected ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 border border-rose-200">
                                  <X className="h-3.5 w-3.5" /> Từ chối
                                </span>
                              ) : (
                                <span className="text-xs text-slate-400">{req.requestStatus}</span>
                              )}
                            </td>

                            {/* Thao tác duyệt */}
                            <td className="py-4 pl-4 pr-5 text-right">
                              {isPending ? (
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    onClick={() => handleOpenReviewModal(req, 'APPROVED')}
                                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 transition"
                                  >
                                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                                    <span>Phê Duyệt</span>
                                  </button>
                                  <button
                                    onClick={() => handleOpenReviewModal(req, 'REJECTED')}
                                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                    <span>Từ chối</span>
                                  </button>
                                </div>
                              ) : (
                                <div className="text-xs text-slate-400">
                                  <p className="font-medium text-slate-600">{req.reviewerName || 'Trưởng đơn vị'}</p>
                                  {req.reviewedAt && (
                                    <p className="text-[10px]">{new Date(req.reviewedAt).toLocaleDateString('vi-VN')}</p>
                                  )}
                                  {req.reviewComment && (
                                    <p className="text-[11px] italic text-slate-500 mt-0.5 truncate max-w-[150px]" title={req.reviewComment}>
                                      "{req.reviewComment}"
                                    </p>
                                  )}
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

      </div>

      {/* ==================== 7. MODAL: XÉT DUYỆT / TỪ CHỐI YÊU CẦU ==================== */}
      {reviewModalOpen && selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-xl border border-slate-200 animate-in zoom-in-95">
            {/* Header */}
            <div className={`flex items-center justify-between border-b px-6 py-4 ${
              reviewAction === 'APPROVED' ? 'bg-emerald-50/80 border-emerald-100' : 'bg-rose-50/80 border-rose-100'
            }`}>
              <div className="flex items-center gap-2.5">
                <div className={`flex h-9 w-9 items-center justify-center rounded-lg text-white font-bold ${
                  reviewAction === 'APPROVED' ? 'bg-emerald-600' : 'bg-rose-600'
                }`}>
                  {reviewAction === 'APPROVED' ? <Check className="h-5 w-5 stroke-[3]" /> : <X className="h-5 w-5 stroke-[3]" />}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {reviewAction === 'APPROVED' ? 'Phê Duyệt Đề Nghị Cập Nhật Hồ Sơ' : 'Từ Chối Đề Nghị Cập Nhật'}
                  </h3>
                  <p className="text-xs text-slate-500">Mã yêu cầu: #{selectedRequest.requestId}</p>
                </div>
              </div>
              <button
                onClick={() => setReviewModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Form review */}
            <form onSubmit={handleSubmitReview} className="p-6 space-y-4">
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 space-y-2 text-xs">
                <p><span className="font-semibold text-slate-600">Cán bộ đề nghị:</span> <span className="font-bold text-slate-900 text-sm">{selectedRequest.requesterName}</span></p>
                <p><span className="font-semibold text-slate-600">Tiêu đề:</span> <span className="font-medium text-slate-800">{selectedRequest.requestTitle}</span></p>
                {selectedRequest.requestDescription && (
                  <p><span className="font-semibold text-slate-600">Giải trình:</span> <span className="italic text-slate-700">"{selectedRequest.requestDescription}"</span></p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {reviewAction === 'APPROVED' ? 'Ý kiến phê duyệt của Trưởng đơn vị:' : 'Lý do từ chối (bắt buộc để gửi cán bộ): *'}
                </label>
                <textarea
                  rows={3}
                  required={reviewAction === 'REJECTED'}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder={
                    reviewAction === 'APPROVED'
                      ? 'Nhập ý kiến thẩm định (VD: Đã đối chiếu văn bằng gốc hợp lệ, đồng ý cập nhật)...'
                      : 'Nêu rõ lý do từ chối (VD: Bản scan văn bằng bị mờ, cần bổ sung bản công chứng)...'
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs sm:text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/10"
                />
              </div>

              {reviewAction === 'APPROVED' && (
                <div className="flex items-start gap-2 p-2.5 rounded-lg bg-emerald-50 text-emerald-800 text-xs border border-emerald-200">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
                  <span>Sau khi phê duyệt, dữ liệu mới sẽ được cập nhật trực tiếp vào hồ sơ lý lịch viên chức.</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setReviewModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold text-white shadow-xs transition disabled:opacity-50 ${
                    reviewAction === 'APPROVED' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {submittingReview && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
                  <span>{reviewAction === 'APPROVED' ? 'Xác Nhận Phê Duyệt' : 'Xác Nhận Từ Chối'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== 7. TAB 3: ĐÁNH GIÁ & XẾP LOẠI VIÊN CHỨC (NĐ 90/2020) ==================== */}
        {activeTab === 'EVALUATION' && (
          <UnitEvaluationTab
            onViewStaffDetail={(item) => {
              const fullStaff = employees.find((e) => e.employeeId === item.employeeId) || item;
              handleViewDetail(fullStaff);
            }}
          />
        )}

        {/* ==================== 8. MODAL: SƠ YẾU LÝ LỊCH VIÊN CHỨC (MẪU 2C-BNV / HS01) ==================== */}
      <StaffRecordModal
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        staff={selectedStaff}
        staffList={filteredEmployees}
        onSelectStaff={(nextStaff) => setSelectedStaff(nextStaff)}
        unitName={unitInfo?.unitName || user?.unitName}
      />

      {/* ==================== 9. MODAL: THÊM / CẬP NHẬT CÁN BỘ ==================== */}
      {editModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                  {isCreating ? <Plus className="h-4 w-4" /> : <Edit3 className="h-4 w-4" />}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {isCreating ? 'Thêm Cán Bộ Mới Vào Đơn Vị' : 'Cập Nhật Hồ Sơ Cán Bộ'}
                  </h3>
                  <p className="text-xs text-slate-500">Đơn vị: {unitInfo?.unitName || user?.unitName}</p>
                </div>
              </div>
              <button
                onClick={() => setEditModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mã cán bộ *</label>
                  <input
                    type="text"
                    required
                    value={formData.employeeCode}
                    onChange={e => setFormData({ ...formData, employeeCode: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/10"
                    placeholder="VD: CB01099"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Họ và tên *</label>
                  <input
                    type="text"
                    required
                    value={formData.birthName}
                    onChange={e => setFormData({ ...formData, birthName: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/10"
                    placeholder="VD: Nguyễn Văn An"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Giới tính</label>
                  <select
                    value={formData.gender}
                    onChange={e => setFormData({ ...formData, gender: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/10"
                  >
                    <option value="Nam">Nam</option>
                    <option value="Nữ">Nữ</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Ngày sinh</label>
                  <input
                    type="date"
                    value={formData.dateOfBirth}
                    onChange={e => setFormData({ ...formData, dateOfBirth: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/10"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Số CCCD *</label>
                  <input
                    type="text"
                    required
                    value={formData.identityNumber}
                    onChange={e => setFormData({ ...formData, identityNumber: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/10"
                    placeholder="VD: 038089001234"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Chức vụ</label>
                  <input
                    type="text"
                    value={formData.currentPosition}
                    onChange={e => setFormData({ ...formData, currentPosition: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/10"
                    placeholder="VD: Giảng viên, Chuyên viên..."
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Ngạch viên chức</label>
                  <input
                    type="text"
                    value={formData.civilServiceRank}
                    onChange={e => setFormData({ ...formData, civilServiceRank: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/10"
                    placeholder="VD: Giảng viên (hạng III)"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Trình độ chuyên môn</label>
                  <select
                    value={formData.highestQualification}
                    onChange={e => setFormData({ ...formData, highestQualification: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/10"
                  >
                    <option value="Tiến sĩ">Tiến sĩ</option>
                    <option value="Thạc sĩ">Thạc sĩ</option>
                    <option value="Đại học">Đại học</option>
                    <option value="Cao đẳng">Cao đẳng</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nhiệm vụ / Chuyên môn chính</label>
                  <input
                    type="text"
                    value={formData.mainDuty}
                    onChange={e => setFormData({ ...formData, mainDuty: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/10"
                    placeholder="VD: Giảng dạy và Nghiên cứu khoa học..."
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition disabled:opacity-50"
                >
                  {submitting && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
                  <span>{isCreating ? 'Tạo Mới' : 'Lưu Thay Đổi'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
