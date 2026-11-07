import { useEffect, useState, useMemo, useCallback } from 'react';
import {
  Award, CheckCircle2, AlertTriangle, AlertCircle, Save,
  Send, FileSpreadsheet, RefreshCw, Search, Filter,
  ShieldCheck, HelpCircle, Clock, Check, Users, Sparkles
} from 'lucide-react';
import { useAuth } from '@/shared/auth/useAuth';
import { useToast } from '@/shared/toast/ToastContext';
import {
  fetchUnitEvaluations,
  fetchEvaluationSummary,
  batchSaveEvaluations,
  submitUnitEvaluations,
  exportEvaluationsToCsv
} from '../api/evaluationApi';

const CLASSIFICATION_OPTIONS = [
  {
    key: 'EXCELLENT',
    label: 'Xuất sắc',
    fullLabel: 'Hoàn thành xuất sắc nhiệm vụ',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
    btnClass: 'hover:bg-purple-50 text-purple-700 border-purple-200',
    activeClass: 'bg-purple-600 text-white border-purple-600 shadow-xs',
    accentColor: 'text-purple-600',
  },
  {
    key: 'GOOD',
    label: 'Tốt',
    fullLabel: 'Hoàn thành tốt nhiệm vụ',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    btnClass: 'hover:bg-emerald-50 text-emerald-700 border-emerald-200',
    activeClass: 'bg-emerald-600 text-white border-emerald-600 shadow-xs',
    accentColor: 'text-emerald-600',
  },
  {
    key: 'SATISFACTORY',
    label: 'Hoàn thành',
    fullLabel: 'Hoàn thành nhiệm vụ',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    btnClass: 'hover:bg-amber-50 text-amber-700 border-amber-200',
    activeClass: 'bg-amber-600 text-white border-amber-600 shadow-xs',
    accentColor: 'text-amber-600',
  },
  {
    key: 'UNSATISFACTORY',
    label: 'Không hoàn thành',
    fullLabel: 'Không hoàn thành nhiệm vụ',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    btnClass: 'hover:bg-rose-50 text-rose-700 border-rose-200',
    activeClass: 'bg-rose-600 text-white border-rose-600 shadow-xs',
    accentColor: 'text-rose-600',
  },
];

export default function UnitEvaluationTab({ onViewStaffDetail }) {
  const { token, user } = useAuth();
  const toast = useToast();

  const [selectedYear, setSelectedYear] = useState(2026);
  const [evaluations, setEvaluations] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Local state for edits: { [employeeId]: { classification, note, isDirty } }
  const [localRatings, setLocalRatings] = useState({});
  const [searchQuery, setSearchQuery] = useState('');
  const [classificationFilter, setClassificationFilter] = useState('ALL');
  const [confirmSubmitModalOpen, setConfirmSubmitModalOpen] = useState(false);

  // Load data
  const loadData = useCallback(async (year, signal) => {
    setLoading(true);
    try {
      const [evalList, sumData] = await Promise.all([
        fetchUnitEvaluations(year, token, signal),
        fetchEvaluationSummary(year, token, signal),
      ]);
      setEvaluations(evalList || []);
      setSummary(sumData);

      // Populate local edits map
      const initialMap = {};
      (evalList || []).forEach((item) => {
        initialMap[item.employeeId] = {
          classification: item.classification || 'UNRATED',
          note: item.note || '',
          isDirty: false,
        };
      });
      setLocalRatings(initialMap);
    } catch (err) {
      if (err?.name !== 'AbortError') {
        toast.error(err?.message || 'Không thể tải dữ liệu đánh giá thi đua');
      }
    } finally {
      setLoading(false);
    }
  }, [token, toast]);

  useEffect(() => {
    const controller = new AbortController();
    loadData(selectedYear, controller.signal);
    return () => controller.abort();
  }, [selectedYear, loadData]);

  // Handle single classification change in memory
  const handleClassificationChange = (employeeId, newClassification) => {
    setLocalRatings((prev) => {
      const current = prev[employeeId] || {};
      const updatedClassification = current.classification === newClassification ? 'UNRATED' : newClassification;
      return {
        ...prev,
        [employeeId]: {
          ...current,
          classification: updatedClassification,
          isDirty: true,
        },
      };
    });
  };

  // Handle note change
  const handleNoteChange = (employeeId, newNote) => {
    setLocalRatings((prev) => {
      const current = prev[employeeId] || {};
      return {
        ...prev,
        [employeeId]: {
          ...current,
          note: newNote,
          isDirty: true,
        },
      };
    });
  };

  // Quick set all UNRATED to GOOD
  const handleQuickSetRemainingGood = () => {
    setLocalRatings((prev) => {
      const next = { ...prev };
      let updatedCount = 0;
      evaluations.forEach((item) => {
        const cur = next[item.employeeId];
        if (!cur || cur.classification === 'UNRATED' || !cur.classification) {
          next[item.employeeId] = {
            ...cur,
            classification: 'GOOD',
            note: cur?.note || 'Hoàn thành tốt các nhiệm vụ chuyên môn và công tác đơn vị',
            isDirty: true,
          };
          updatedCount++;
        }
      });
      if (updatedCount > 0) {
        toast.success(`Đã tự động gán "Hoàn thành tốt nhiệm vụ" cho ${updatedCount} cán bộ còn lại!`);
      } else {
        toast.info('Tất cả cán bộ trong danh sách đã có kết quả xếp loại.');
      }
      return next;
    });
  };

  // Check if there are unsaved changes
  const hasChanges = useMemo(() => {
    return Object.values(localRatings).some((item) => item.isDirty);
  }, [localRatings]);

  // Real-time calculated statistics based on localRatings
  const realTimeStats = useMemo(() => {
    const total = evaluations.length;
    let excellent = 0;
    let good = 0;
    let satisfactory = 0;
    let unsatisfactory = 0;
    let unrated = 0;

    evaluations.forEach((item) => {
      const rating = localRatings[item.employeeId]?.classification || item.classification || 'UNRATED';
      switch (rating) {
        case 'EXCELLENT':
          excellent++;
          break;
        case 'GOOD':
          good++;
          break;
        case 'SATISFACTORY':
          satisfactory++;
          break;
        case 'UNSATISFACTORY':
          unsatisfactory++;
          break;
        default:
          unrated++;
          break;
      }
    });

    const rated = total - unrated;
    const maxExcellentAllowed = Math.floor(total * 0.20);
    const excellentPercentage = total > 0 ? (excellent * 100.0) / total : 0;
    const isExceeding = excellent > maxExcellentAllowed;

    return {
      total,
      rated,
      excellent,
      good,
      satisfactory,
      unsatisfactory,
      unrated,
      maxExcellentAllowed,
      excellentPercentage: Math.round(excellentPercentage * 10) / 10,
      isExceeding,
    };
  }, [evaluations, localRatings]);

  // Save draft
  const handleSaveDraft = async () => {
    setSaving(true);
    try {
      const items = evaluations.map((emp) => {
        const rating = localRatings[emp.employeeId] || {};
        return {
          employeeId: emp.employeeId,
          evaluationYear: selectedYear,
          classification: rating.classification || 'UNRATED',
          note: rating.note || '',
        };
      });

      await batchSaveEvaluations(
        {
          evaluationYear: selectedYear,
          status: 'DRAFT',
          items,
        },
        token
      );

      toast.success(`Đã lưu dự thảo kết quả đánh giá năm ${selectedYear} thành công!`);
      loadData(selectedYear);
    } catch (err) {
      toast.error(err?.message || 'Có lỗi xảy ra khi lưu bảng đánh giá');
    } finally {
      setSaving(false);
    }
  };

  // Submit to TCCB
  const handleSubmitToTccb = async () => {
    if (realTimeStats.isExceeding) {
      toast.error(
        `Không thể gửi duyệt: Tỷ lệ Hoàn thành xuất sắc nhiệm vụ đang là ${realTimeStats.excellent}/${realTimeStats.total} (${realTimeStats.excellentPercentage}%), vượt quá trần 20% (${realTimeStats.maxExcellentAllowed} người) theo Nghị định 90/2020/NĐ-CP!`
      );
      return;
    }

    setSubmitting(true);
    try {
      // Save changes first
      const items = evaluations.map((emp) => {
        const rating = localRatings[emp.employeeId] || {};
        return {
          employeeId: emp.employeeId,
          evaluationYear: selectedYear,
          classification: rating.classification || 'UNRATED',
          note: rating.note || '',
        };
      });

      await batchSaveEvaluations(
        {
          evaluationYear: selectedYear,
          status: 'SUBMITTED',
          items,
        },
        token
      );

      const updatedSum = await submitUnitEvaluations(selectedYear, token);
      setSummary(updatedSum);
      setConfirmSubmitModalOpen(false);
      toast.success(
        `Đã gửi chính thức kết quả đánh giá xếp loại năm ${selectedYear} của đơn vị lên Phòng Tổ chức Cán bộ thành công!`
      );
      loadData(selectedYear);
    } catch (err) {
      toast.error(err?.message || 'Không thể gửi kết quả đánh giá lên cấp trên');
    } finally {
      setSubmitting(false);
    }
  };

  // Export CSV
  const handleExportCsv = () => {
    try {
      const currentList = evaluations.map((item) => {
        const local = localRatings[item.employeeId] || {};
        const classification = local.classification || item.classification;
        const opt = CLASSIFICATION_OPTIONS.find((o) => o.key === classification);
        return {
          ...item,
          classification,
          classificationLabel: opt ? opt.fullLabel : 'Chưa đánh giá',
          note: local.note !== undefined ? local.note : item.note,
        };
      });
      exportEvaluationsToCsv(currentList, summary, selectedYear);
      toast.success(`Đã xuất Bảng tổng hợp đánh giá xếp loại năm ${selectedYear} ra file Excel thành công!`);
    } catch (err) {
      toast.error(err?.message || 'Không thể xuất file báo cáo');
    }
  };

  // Filtered rows for display
  const filteredList = useMemo(() => {
    return evaluations.filter((item) => {
      const local = localRatings[item.employeeId] || {};
      const classification = local.classification || item.classification || 'UNRATED';

      // Classification filter
      if (classificationFilter !== 'ALL' && classification !== classificationFilter) {
        return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const code = (item.employeeCode || '').toLowerCase();
        const name = (item.fullName || '').toLowerCase();
        const pos = (item.currentPosition || '').toLowerCase();
        return code.includes(q) || name.includes(q) || pos.includes(q);
      }

      return true;
    });
  }, [evaluations, localRatings, classificationFilter, searchQuery]);

  return (
    <div className="space-y-6">
      {/* 1. Header & Controls Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Left: Year & Title */}
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-50 text-purple-700 border border-purple-200">
              <Award className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-base font-bold text-slate-900">
                  Đánh Giá & Xếp Loại Viên Chức
                </h2>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-slate-500">Năm:</span>
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                    disabled={saving || submitting}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-800 shadow-2xs focus:border-purple-500 focus:outline-hidden"
                  >
                    <option value={2026}>2026 (Năm học hiện tại)</option>
                    <option value={2025}>2025 (Năm trước)</option>
                    <option value={2024}>2024</option>
                  </select>
                </div>
                {/* Status Badge */}
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold border ${
                    summary?.status === 'SUBMITTED'
                      ? 'bg-blue-50 text-blue-700 border-blue-200'
                      : summary?.status === 'APPROVED'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}
                >
                  {summary?.statusLabel || 'Dự thảo'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Áp dụng quy chuẩn đánh giá, phân loại chất lượng viên chức theo{' '}
                <span className="font-semibold text-slate-700">Nghị định số 90/2020/NĐ-CP</span>
              </p>
            </div>
          </div>

          {/* Right: Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleQuickSetRemainingGood}
              disabled={loading || saving || submitting}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100/80 active:scale-95 transition disabled:opacity-50"
              title="Tự động xếp loại Hoàn thành tốt cho các cán bộ chưa đánh giá"
            >
              <Sparkles className="h-4 w-4" />
              <span>Gán nhanh loại Tốt</span>
            </button>

            <button
              type="button"
              onClick={handleSaveDraft}
              disabled={loading || saving || submitting || !hasChanges}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold shadow-xs transition active:scale-95 disabled:opacity-50 ${
                hasChanges
                  ? 'bg-amber-600 text-white hover:bg-amber-700'
                  : 'bg-slate-100 text-slate-500 border border-slate-200'
              }`}
            >
              <Save className={`h-4 w-4 ${saving ? 'animate-spin' : ''}`} />
              <span>{saving ? 'Đang lưu...' : hasChanges ? 'Lưu Dự Thảo *' : 'Đã lưu'}</span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmSubmitModalOpen(true)}
              disabled={loading || saving || submitting || realTimeStats.isExceeding}
              className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-purple-700 active:scale-95 disabled:opacity-50 transition"
              title="Gửi bảng đánh giá xếp loại chính thức lên Phòng TCCB"
            >
              <Send className={`h-4 w-4 ${submitting ? 'animate-spin' : ''}`} />
              <span>Gửi Duyệt (Phòng TCCB)</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={loading || evaluations.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 active:scale-95 disabled:opacity-50 transition"
              title="Xuất bảng đánh giá sang file Excel"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
              <span>Xuất Excel</span>
            </button>

            <button
              type="button"
              onClick={() => loadData(selectedYear)}
              disabled={loading}
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-50 transition"
              title="Tải lại dữ liệu"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-purple-600' : ''}`} />
            </button>
          </div>
        </div>

        {/* 2. Real-time 20% Limit Progress Banner (Rule Engine) */}
        <div className="mt-5 pt-4 border-t border-slate-100">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-800">
                Hạn mức Hoàn Thành Xuất Sắc Nhiệm Vụ (Nghị định 90/2020/NĐ-CP):
              </span>
              <span className="text-xs font-mono font-semibold text-slate-600">
                {realTimeStats.excellent} / {realTimeStats.total} cán bộ ({realTimeStats.excellentPercentage}%)
              </span>
            </div>

            <div>
              {realTimeStats.isExceeding ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-700 border border-rose-300 animate-pulse">
                  <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
                  VƯỢT TRẦN 20% (Tối đa {realTimeStats.maxExcellentAllowed} người)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-200">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  Hợp lệ theo quy định (Tối đa {realTimeStats.maxExcellentAllowed} người - 20%)
                </span>
              )}
            </div>
          </div>

          {/* Progress Bar */}
          <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            {/* 20% marker mark */}
            <div
              className="absolute top-0 bottom-0 z-10 w-0.5 bg-slate-400"
              style={{ left: '20%' }}
              title="Ngưỡng trần quy định: 20%"
            />
            <div
              className={`h-full transition-all duration-300 rounded-full ${
                realTimeStats.isExceeding ? 'bg-rose-500' : 'bg-purple-600'
              }`}
              style={{ width: `${Math.min(realTimeStats.excellentPercentage, 100)}%` }}
            />
          </div>

          {realTimeStats.isExceeding && (
            <p className="text-xs text-rose-600 font-medium mt-1.5 flex items-center gap-1">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              Đơn vị đang đề xuất {realTimeStats.excellent} cán bộ xuất sắc, vượt quá quy định{' '}
              {realTimeStats.excellent - realTimeStats.maxExcellentAllowed} người. Vui lòng chuyển bớt sang mức "Hoàn thành tốt nhiệm vụ" trước khi nộp lên Phòng TCCB!
            </p>
          )}
        </div>
      </div>

      {/* 3. 4-Category Statistics KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:gap-4">
        {/* Xuất sắc */}
        <div
          onClick={() => setClassificationFilter(classificationFilter === 'EXCELLENT' ? 'ALL' : 'EXCELLENT')}
          className={`cursor-pointer rounded-2xl border p-4 transition ${
            classificationFilter === 'EXCELLENT'
              ? 'border-purple-500 bg-purple-50/80 ring-2 ring-purple-500/20'
              : 'border-slate-200 bg-white hover:border-purple-200 hover:bg-purple-50/30'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-purple-700">Xuất Sắc</span>
            <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[11px] font-bold text-purple-800">
              {realTimeStats.excellentPercentage}%
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">{realTimeStats.excellent}</span>
            <span className="text-xs text-slate-500">cán bộ</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1 truncate">Chiến sĩ thi đua / Nổi bật</p>
        </div>

        {/* Tốt */}
        <div
          onClick={() => setClassificationFilter(classificationFilter === 'GOOD' ? 'ALL' : 'GOOD')}
          className={`cursor-pointer rounded-2xl border p-4 transition ${
            classificationFilter === 'GOOD'
              ? 'border-emerald-500 bg-emerald-50/80 ring-2 ring-emerald-500/20'
              : 'border-slate-200 bg-white hover:border-emerald-200 hover:bg-emerald-50/30'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-700">Tốt</span>
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
              {realTimeStats.total > 0
                ? Math.round((realTimeStats.good * 100) / realTimeStats.total)
                : 0}
              %
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">{realTimeStats.good}</span>
            <span className="text-xs text-slate-500">cán bộ</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1 truncate">Lao động tiên tiến</p>
        </div>

        {/* Hoàn thành */}
        <div
          onClick={() => setClassificationFilter(classificationFilter === 'SATISFACTORY' ? 'ALL' : 'SATISFACTORY')}
          className={`cursor-pointer rounded-2xl border p-4 transition ${
            classificationFilter === 'SATISFACTORY'
              ? 'border-amber-500 bg-amber-50/80 ring-2 ring-amber-500/20'
              : 'border-slate-200 bg-white hover:border-amber-200 hover:bg-amber-50/30'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-700">Hoàn Thành</span>
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
              {realTimeStats.total > 0
                ? Math.round((realTimeStats.satisfactory * 100) / realTimeStats.total)
                : 0}
              %
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">{realTimeStats.satisfactory}</span>
            <span className="text-xs text-slate-500">cán bộ</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1 truncate">Đạt định mức giờ giảng</p>
        </div>

        {/* Không hoàn thành & Chưa đánh giá */}
        <div
          onClick={() => setClassificationFilter(classificationFilter === 'UNSATISFACTORY' ? 'ALL' : 'UNSATISFACTORY')}
          className={`cursor-pointer rounded-2xl border p-4 transition ${
            classificationFilter === 'UNSATISFACTORY'
              ? 'border-rose-500 bg-rose-50/80 ring-2 ring-rose-500/20'
              : 'border-slate-200 bg-white hover:border-rose-200 hover:bg-rose-50/30'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-700">Không HT / Chưa xét</span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
              {realTimeStats.unsatisfactory + realTimeStats.unrated}
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-rose-600">{realTimeStats.unsatisfactory}</span>
            <span className="text-xs text-slate-500">không HT</span>
            {realTimeStats.unrated > 0 && (
              <span className="text-xs font-bold text-amber-600">({realTimeStats.unrated} chờ)</span>
            )}
          </div>
          <p className="text-[11px] text-slate-500 mt-1 truncate">Vi phạm / Chưa hoàn thành</p>
        </div>
      </div>

      {/* 4. Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Search */}
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên, mã cán bộ, chức vụ..."
            className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-4 text-xs font-medium text-slate-800 shadow-2xs focus:border-purple-500 focus:outline-hidden"
          />
        </div>

        {/* Filter Chips */}
        <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
          <span className="text-xs text-slate-500 flex items-center gap-1 mr-1">
            <Filter className="h-3.5 w-3.5" /> Lọc:
          </span>
          {[
            { key: 'ALL', label: `Tất cả (${evaluations.length})` },
            { key: 'EXCELLENT', label: `Xuất sắc (${realTimeStats.excellent})` },
            { key: 'GOOD', label: `Tốt (${realTimeStats.good})` },
            { key: 'SATISFACTORY', label: `Hoàn thành (${realTimeStats.satisfactory})` },
            { key: 'UNSATISFACTORY', label: `Không HT (${realTimeStats.unsatisfactory})` },
            { key: 'UNRATED', label: `Chờ xét (${realTimeStats.unrated})` },
          ].map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => setClassificationFilter(chip.key)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                classificationFilter === chip.key
                  ? 'bg-slate-800 text-white shadow-2xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {/* 5. Evaluations Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <RefreshCw className="h-8 w-8 animate-spin text-purple-600" />
            <span className="text-sm font-semibold text-slate-600">
              Đang tải danh sách đánh giá thi đua năm {selectedYear}...
            </span>
          </div>
        ) : filteredList.length === 0 ? (
          <div className="py-16 text-center">
            <Users className="mx-auto h-12 w-12 text-slate-300 mb-3" />
            <h3 className="text-sm font-bold text-slate-800 mb-1">
              Không tìm thấy cán bộ nào
            </h3>
            <p className="text-xs text-slate-500">
              Thử tìm kiếm với từ khóa khác hoặc xóa bộ lọc phân loại.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/90 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                  <th className="py-3.5 pl-5 pr-2 w-12 text-center">STT</th>
                  <th className="py-3.5 px-3 min-w-[200px]">Cán Bộ Viên Chức</th>
                  <th className="py-3.5 px-3 min-w-[150px]">Chức Vụ / Học Vị</th>
                  <th className="py-3.5 px-3 min-w-[340px]">
                    Xếp Loại Chất Lượng (Nghị Định 90/2020)
                  </th>
                  <th className="py-3.5 px-3 min-w-[240px]">Nhận Xét / Đề Xuất Khen Thưởng</th>
                  <th className="py-3.5 pr-5 pl-2 w-20 text-center">Trạng Thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredList.map((item, index) => {
                  const local = localRatings[item.employeeId] || {};
                  const currentClass = local.classification || item.classification || 'UNRATED';
                  const currentNote = local.note !== undefined ? local.note : item.note || '';
                  const isDirty = local.isDirty;

                  return (
                    <tr
                      key={item.employeeId}
                      className={`hover:bg-purple-50/30 transition ${
                        isDirty ? 'bg-amber-50/30' : ''
                      }`}
                    >
                      {/* STT */}
                      <td className="py-3.5 pl-5 pr-2 text-center text-slate-400 font-mono">
                        {index + 1}
                      </td>

                      {/* Info */}
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-2.5">
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onViewStaffDetail && onViewStaffDetail(item)}
                              className="font-bold text-slate-900 hover:text-purple-600 transition truncate text-left block"
                              title="Xem toàn văn Sơ yếu lý lịch Mẫu 2C-BNV"
                            >
                              {item.fullName}
                            </button>
                            <span className="font-mono text-[11px] text-slate-500">
                              {item.employeeCode}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Position & Edu */}
                      <td className="py-3.5 px-3">
                        <div className="font-semibold text-slate-800">{item.currentPosition}</div>
                        <div className="text-[11px] text-slate-500">
                          {item.highestQualification || 'Đại học'} • {item.civilServiceRank || 'Viên chức'}
                        </div>
                      </td>

                      {/* Classification Buttons (4 levels) */}
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {CLASSIFICATION_OPTIONS.map((opt) => {
                            const isSelected = currentClass === opt.key;
                            return (
                              <button
                                key={opt.key}
                                type="button"
                                onClick={() =>
                                  handleClassificationChange(item.employeeId, opt.key)
                                }
                                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold border transition active:scale-95 ${
                                  isSelected
                                    ? opt.activeClass
                                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                }`}
                                title={opt.fullLabel}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </td>

                      {/* Note */}
                      <td className="py-3.5 px-3">
                        <input
                          type="text"
                          value={currentNote}
                          onChange={(e) => handleNoteChange(item.employeeId, e.target.value)}
                          placeholder="Ghi chú thành tích, đề xuất khen thưởng..."
                          className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-2.5 py-1 text-xs text-slate-800 focus:bg-white focus:border-purple-500 focus:outline-hidden transition"
                        />
                      </td>

                      {/* Status */}
                      <td className="py-3.5 pr-5 pl-2 text-center">
                        {isDirty ? (
                          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700 border border-amber-200">
                            Chưa lưu
                          </span>
                        ) : currentClass === 'UNRATED' ? (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                            Chờ xét
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                            Đã lưu
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Table Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/60 px-5 py-3 text-xs text-slate-500">
          <div>
            Đang hiển thị <span className="font-bold text-slate-700">{filteredList.length}</span> /{' '}
            <span className="font-bold text-slate-700">{evaluations.length}</span> cán bộ đơn vị
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-purple-600" />
            <span className="text-[11px] font-medium text-slate-600">
              Dữ liệu lưu độc lập theo từng năm đánh giá
            </span>
          </div>
        </div>
      </div>

      {/* 6. Confirmation Modal: Submit to Phòng TCCB */}
      {confirmSubmitModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="relative w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 bg-purple-50/70 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-purple-600 text-white">
                  <Send className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Xác Nhận Nộp Kết Quả Đánh Giá Năm {selectedYear}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Gửi biên bản họp xét thi đua lên Phòng Tổ chức Cán bộ
                  </p>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div className="rounded-xl bg-slate-50 p-4 border border-slate-200/80 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Tổng số cán bộ đơn vị:</span>
                  <span className="font-bold text-slate-800">{realTimeStats.total} cán bộ</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-purple-700 font-semibold">Hoàn thành xuất sắc:</span>
                  <span className="font-bold text-purple-700">
                    {realTimeStats.excellent} ({realTimeStats.excellentPercentage}%)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-emerald-700 font-semibold">Hoàn thành tốt:</span>
                  <span className="font-bold text-emerald-700">{realTimeStats.good}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-amber-700 font-semibold">Hoàn thành nhiệm vụ:</span>
                  <span className="font-bold text-amber-700">{realTimeStats.satisfactory}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-rose-700 font-semibold">Không hoàn thành:</span>
                  <span className="font-bold text-rose-700">{realTimeStats.unsatisfactory}</span>
                </div>
              </div>

              <div className="rounded-xl bg-blue-50/80 p-3.5 border border-blue-200/80 text-xs text-blue-800">
                <p className="font-semibold mb-1">Quy định thẩm định:</p>
                <p>
                  Sau khi nộp, Phòng Tổ chức Cán bộ và Hội đồng Thi đua - Khen thưởng Nhà trường sẽ thẩm định dựa trên biên bản họp đơn vị và tổng hợp trình Hiệu trưởng phê duyệt chính thức.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmSubmitModalOpen(false)}
                  disabled={submitting}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  Hủy Bỏ
                </button>
                <button
                  type="button"
                  onClick={handleSubmitToTccb}
                  disabled={submitting}
                  className="rounded-xl bg-purple-600 px-4 py-2 text-xs font-semibold text-white hover:bg-purple-700 shadow-xs active:scale-95 transition"
                >
                  {submitting ? 'Đang gửi...' : 'Xác Nhận Gửi Lên Phòng TCCB'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
