import { useEffect, useState, useMemo, useCallback } from 'react';
import {
  Award, AlertTriangle, AlertCircle, Save,
  Send, FileSpreadsheet, RefreshCw, Search, Filter,
  ShieldCheck, Sparkles,
  Lock, RotateCcw, MessageSquare, XCircle
} from 'lucide-react';
import { useAuth } from '@/shared/auth/useAuth';
import { useToast } from '@/shared/toast/ToastContext';
import LoadError from '@/shared/components/LoadError';
import StatsBar from '@/shared/components/StatsBar';
import { TABLE_CLASSES } from '@/shared/components/DataTable';
import { currentYear, evaluationYears } from '@/shared/data/evaluationYears';
import {
  fetchUnitEvaluations,
  fetchEvaluationSummary,
  batchSaveEvaluations,
  submitUnitEvaluations,
  withdrawUnitEvaluations,
  exportEvaluationsToCsv
} from '../api/evaluationApi';
import { SCORE_LIMITS, clampScore, levelOfScore, totalScore } from '@/shared/utils/evaluationScore';

const CLASSIFICATION_OPTIONS = [
  {
    key: 'EXCELLENT',
    label: 'Xuất sắc',
    fullLabel: 'Hoàn thành xuất sắc nhiệm vụ',
    activeClass: 'bg-blue-700 text-white border-blue-700',
  },
  {
    key: 'GOOD',
    label: 'Tốt',
    fullLabel: 'Hoàn thành tốt nhiệm vụ',
    activeClass: 'bg-gray-800 text-white border-gray-800',
  },
  {
    key: 'SATISFACTORY',
    label: 'Hoàn thành',
    fullLabel: 'Hoàn thành nhiệm vụ',
    activeClass: 'bg-amber-700 text-white border-amber-700',
  },
  {
    key: 'UNSATISFACTORY',
    label: 'Không hoàn thành',
    fullLabel: 'Không hoàn thành nhiệm vụ',
    activeClass: 'bg-rose-700 text-white border-rose-700',
  },
];

// Trưởng đơn vị do Phòng TCCB xếp loại, người đã có kết quả duyệt ở đơn vị khác hoặc đã chuyển đi thì chỉ xem
function isReadOnlyRow(item) {
  return Boolean(item?.unitLeader || item?.ratedByOtherUnit || item?.transferredOut);
}

function readOnlyRowLabel(item) {
  if (item.ratedByOtherUnit) return 'Đơn vị khác';
  if (item.transferredOut) return 'Đã chuyển đi';
  return item.classification && item.classification !== 'UNRATED' ? 'TCCB đã xếp' : 'TCCB xếp loại';
}

function canSupplement(item) {
  if (isReadOnlyRow(item)) return false;
  return item?.status !== 'APPROVED' || !item.classification || item.classification === 'UNRATED';
}

export default function UnitEvaluationTab({ onViewStaffDetail }) {
  const { token } = useAuth();
  const toast = useToast();

  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [evaluations, setEvaluations] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);

  // Local state for edits: { [employeeId]: { classification, note, isDirty } }
  const [localRatings, setLocalRatings] = useState({});
  const [searchQuery, setSearchQuery] = useState('');
  const [classificationFilter, setClassificationFilter] = useState('ALL');
  const [confirmSubmitModalOpen, setConfirmSubmitModalOpen] = useState(false);
  const [withdrawModalOpen, setWithdrawModalOpen] = useState(false);

  // Load data
  const loadData = useCallback(async (year, signal) => {
    setLoading(true);
    setLoadError('');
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
          generalScore: item.generalScore ?? '',
          resultScore: item.resultScore ?? '',
          isDirty: false,
        };
      });
      setLocalRatings(initialMap);
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setEvaluations([]);
        setSummary(null);
        setLocalRatings({});
        setLoadError(err?.message || 'Lỗi máy chủ');
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    const controller = new AbortController();
    loadData(selectedYear, controller.signal);
    return () => controller.abort();
  }, [selectedYear, loadData]);

  // Kiểm tra trạng thái đã chốt khóa (Chỉ khóa khi đang SUBMITTED chờ duyệt hoặc APPROVED đóng băng; REJECTED được phép sửa lại)
  const isLocked = useMemo(() => {
    return summary?.status === 'SUBMITTED' || summary?.status === 'REVIEWED' || summary?.status === 'APPROVED' || Boolean(summary?.isLocked);
  }, [summary]);
  const isApproved = summary?.status === 'APPROVED';
  const isSubmitted = summary?.status === 'SUBMITTED';
  const isRejected = summary?.status === 'REJECTED';
  const canWithdraw = Boolean(summary?.canWithdraw ?? (isSubmitted && !isApproved));

  const isRowLocked = (employeeId) => {
    const item = evaluations.find((e) => e.employeeId === employeeId);
    if (isReadOnlyRow(item)) return true;
    if (!isLocked) return false;
    if (!isApproved) return true;
    return !canSupplement(item);
  };

  // Sau khi kỳ đã duyệt, chỉ còn bổ sung được cho người chưa có kết quả đã duyệt
  const hasUnsentSupplement =
    isApproved &&
    evaluations.some((e) => !isReadOnlyRow(e) && e.status !== 'APPROVED' && e.classification && e.classification !== 'UNRATED');

  // Handle single classification change in memory
  const handleClassificationChange = (employeeId, newClassification) => {
    if (isRowLocked(employeeId)) {
      toast.warning('Cán bộ này đã được chốt duyệt, không thể chỉnh sửa!');
      return;
    }
    setLocalRatings((prev) => {
      const current = prev[employeeId] || {};
      // Thang điểm thì bỏ xếp loại bằng cách xóa điểm, bấm lại nút đang chọn không bỏ
      const updatedClassification = !summary?.scored && current.classification === newClassification ? 'UNRATED' : newClassification;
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

  // Nhập điểm thì mức xếp loại theo tổng điểm, thiếu một trong hai ô thì chưa xếp loại
  const handleScoreChange = (employeeId, field, value) => {
    if (isRowLocked(employeeId)) return;
    setLocalRatings((prev) => {
      const next = { ...prev[employeeId], [field]: clampScore(value, SCORE_LIMITS[field]), isDirty: true };
      next.classification = levelOfScore(totalScore(next.generalScore, next.resultScore));
      return { ...prev, [employeeId]: next };
    });
  };

  // Handle note change
  const handleNoteChange = (employeeId, newNote) => {
    if (isRowLocked(employeeId)) return;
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
    if (isLocked) {
      toast.warning('Bảng thi đua đã chốt khóa, không thể thay đổi!');
      return;
    }
    setLocalRatings((prev) => {
      const next = { ...prev };
      let updatedCount = 0;
      evaluations.filter((item) => !isReadOnlyRow(item)).forEach((item) => {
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
    // Người đã được duyệt ở đơn vị khác không tính vào tổng số và tỷ lệ của đơn vị này
    const counted = evaluations.filter((item) => !item.ratedByOtherUnit);
    const total = counted.length;
    let excellent = 0;
    let good = 0;
    let satisfactory = 0;
    let unsatisfactory = 0;
    let unrated = 0;

    counted.forEach((item) => {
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
    // Thang 100 điểm: 20% tính trên số người Hoàn thành tốt; theo NĐ 90 tính trên tổng số
    const capBase = summary?.scored ? good : total;
    const maxExcellentAllowed = Math.floor(capBase / 5);
    const excellentPercentage = capBase > 0 ? (excellent * 100.0) / capBase : excellent > 0 ? 100 : 0;
    // Kỳ đã duyệt mà không có đánh giá bổ sung thì không còn gì để điều chỉnh
    const frozen = summary?.status === 'APPROVED' && !hasUnsentSupplement;
    const isExceeding = !frozen && excellent > maxExcellentAllowed;

    return {
      total,
      capBase,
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
  }, [evaluations, localRatings, summary, hasUnsentSupplement]);

  // Helper xây dựng danh sách đánh giá chuẩn hóa kiểu dữ liệu
  const buildEvaluationItems = () => {
    return evaluations
      .filter((emp) => emp && emp.employeeId && !isReadOnlyRow(emp))
      .map((emp) => {
        const rating = localRatings[emp.employeeId] || {};
        let classification = rating.classification || 'UNRATED';
        if (!['EXCELLENT', 'GOOD', 'SATISFACTORY', 'UNSATISFACTORY', 'UNRATED'].includes(classification)) {
          classification = 'UNRATED';
        }
        return {
          employeeId: Number(emp.employeeId),
          evaluationYear: Number(selectedYear),
          classification,
          generalScore: rating.generalScore === '' ? null : rating.generalScore ?? null,
          resultScore: rating.resultScore === '' ? null : rating.resultScore ?? null,
          note: rating.note || '',
        };
      });
  };

  // Ô điểm nhập dở hoặc đã xếp loại mà chưa chấm thì báo tên, không gửi lên để khỏi mất điểm
  const findIncompleteScores = () => {
    if (!summary?.scored) return false;
    const incomplete = evaluations.filter((item) => {
      if (isRowLocked(item.employeeId)) return false;
      const rating = localRatings[item.employeeId] || {};
      const total = totalScore(rating.generalScore, rating.resultScore);
      const touched = (rating.generalScore ?? '') !== '' || (rating.resultScore ?? '') !== '';
      return total === null && (touched || (rating.classification && rating.classification !== 'UNRATED'));
    });
    if (incomplete.length > 0) {
      toast.error(`Chưa chấm đủ hai điểm cho: ${incomplete.slice(0, 3).map((item) => item.fullName).join(', ')}${incomplete.length > 3 ? '...' : ''}`);
    }
    return incomplete.length > 0;
  };

  // Save draft
  const handleSaveDraft = async () => {
    if (findIncompleteScores()) return;
    setSaving(true);
    try {
      const items = buildEvaluationItems();

      await batchSaveEvaluations(
        {
          evaluationYear: Number(selectedYear),
          status: 'DRAFT',
          items,
        },
        token
      );

      toast.success(
        isApproved
          ? `Đã gửi đánh giá bổ sung năm ${selectedYear} lên Phòng TCCB, đang chờ duyệt.`
          : `Đã lưu dự thảo kết quả đánh giá năm ${selectedYear} thành công!`
      );
      loadData(selectedYear);
    } catch (err) {
      toast.error(err?.message || 'Có lỗi xảy ra khi lưu bảng đánh giá');
    } finally {
      setSaving(false);
    }
  };

  // Trưởng đơn vị do Phòng TCCB xếp loại nên không tính vào danh sách còn thiếu
  const handleOpenSubmit = () => {
    const missing = evaluations.filter(
      (item) => !isReadOnlyRow(item) && (localRatings[item.employeeId]?.classification || 'UNRATED') === 'UNRATED',
    );
    if (missing.length > 0) {
      const names = missing.slice(0, 3).map((item) => item.fullName || item.employeeCode).join(', ');
      setClassificationFilter('UNRATED');
      toast.error(
        `Chưa thể gửi duyệt. Còn ${missing.length} cán bộ chưa xếp loại: ${names}${missing.length > 3 ? '...' : ''}`
      );
      return;
    }
    if (findIncompleteScores()) return;
    setConfirmSubmitModalOpen(true);
  };

  // Submit to TCCB
  const handleSubmitToTccb = async () => {
    if (realTimeStats.isExceeding) {
      toast.error(
        `Không thể gửi duyệt: đang có ${realTimeStats.excellent} người Hoàn thành xuất sắc, vượt trần 20% ${summary?.scored ? 'số người Hoàn thành tốt' : 'tổng số người'} (tối đa ${realTimeStats.maxExcellentAllowed} người)!`
      );
      return;
    }

    setSubmitting(true);
    try {
      // Save changes first
      const items = buildEvaluationItems();

      await batchSaveEvaluations(
        {
          evaluationYear: Number(selectedYear),
          status: 'DRAFT',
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

  // Withdraw from SUBMITTED back to DRAFT
  const handleWithdrawToDraft = async () => {
    setWithdrawing(true);
    try {
      const updatedSum = await withdrawUnitEvaluations(selectedYear, token);
      setSummary(updatedSum);
      setWithdrawModalOpen(false);
      toast.success(`Đã rút lại bảng đánh giá năm ${selectedYear} về trạng thái Dự thảo. Bạn có thể tiếp tục chỉnh sửa!`);
      loadData(selectedYear);
    } catch (err) {
      toast.error(err?.message || 'Không thể rút lại bảng đánh giá');
    } finally {
      setWithdrawing(false);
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
    <div className="space-y-2.5">
      {/* 1. Header & Controls Bar */}
      <div className="border border-gray-200 bg-white px-3.5 py-2.5 space-y-2.5">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <Award className="h-4 w-4 text-gray-500" />
              <h2 className="text-[13px] font-semibold text-gray-900">
                Đánh Giá &amp; Xếp Loại Cán Bộ ({summary?.scored ? 'thang 100 điểm, NĐ 233/2026 và NĐ 335/2025' : 'Nghị định 90/2020/NĐ-CP'})
              </h2>
              <div className="flex items-center gap-1">
                <span className="text-xs text-gray-500">Năm:</span>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  disabled={saving || submitting}
                  className="rounded-md border border-gray-300 bg-white px-2 py-0.5 text-xs font-semibold text-gray-800 focus:border-blue-700 focus:outline-none"
                >
                  {evaluationYears().map((year) => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
              </div>
              <span
                className={`inline-block px-1.5 py-0 rounded-sm text-[11px] font-medium border leading-5 ${
                  isApproved
                    ? 'bg-gray-800 text-white border-gray-800'
                    : isRejected
                    ? 'bg-rose-50 text-rose-700 border-rose-300'
                    : isSubmitted
                    ? 'bg-amber-50 text-amber-800 border-amber-300'
                    : 'bg-gray-100 text-gray-700 border-gray-300'
                }`}
              >
                {loadError ? 'Chưa rõ trạng thái' : summary?.statusLabel || 'Dự thảo'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {!isLocked && (
              <>
                {!summary?.scored && (
                <button
                  type="button"
                  onClick={handleQuickSetRemainingGood}
                  disabled={loading || Boolean(loadError) || saving || submitting}
                  className="inline-flex items-center gap-1 rounded-md border border-gray-300 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50 transition disabled:opacity-50"
                  title="Tự động xếp loại Hoàn thành tốt cho các cán bộ chưa đánh giá"
                >
                  <Sparkles className="h-3.5 w-3.5 text-gray-600" />
                  <span>Gán nhanh Tốt</span>
                </button>
                )}

                <button
                  type="button"
                  onClick={handleSaveDraft}
                  disabled={loading || saving || submitting || !hasChanges}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition disabled:opacity-50 ${
                    hasChanges
                      ? 'bg-amber-700 text-white hover:bg-amber-800'
                      : 'bg-gray-100 text-gray-500 border border-gray-200'
                  }`}
                >
                  <Save className={`h-3.5 w-3.5 ${saving ? 'animate-spin' : ''}`} />
                  <span>{saving ? 'Đang lưu...' : hasChanges ? 'Lưu dự thảo *' : 'Đã lưu'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenSubmit}
                  disabled={loading || Boolean(loadError) || saving || submitting || realTimeStats.isExceeding}
                  className="inline-flex items-center gap-1 rounded-md bg-blue-700 px-3 py-1 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-50 transition"
                  title="Gửi bảng đánh giá xếp loại chính thức lên Phòng TCCB"
                >
                  <Send className={`h-3.5 w-3.5 ${submitting ? 'animate-spin' : ''}`} />
                  <span>{isRejected ? 'Nộp lại TCCB' : 'Gửi duyệt TCCB'}</span>
                </button>
              </>
            )}

            {isLocked && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-800 border border-gray-300">
                  <Lock className="h-3 w-3" />
                  <span>{isApproved ? 'Đã phê duyệt (Đóng băng)' : 'Đã nộp TCCB (Chờ duyệt)'}</span>
                </span>

                {isApproved && (hasChanges || hasUnsentSupplement) && (
                  <button
                    type="button"
                    onClick={handleSaveDraft}
                    disabled={loading || Boolean(loadError) || saving || realTimeStats.isExceeding}
                    className="inline-flex items-center gap-1 rounded-md bg-blue-700 px-3 py-1 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-50 transition"
                  >
                    <Save className={`h-3.5 w-3.5 ${saving ? 'animate-spin' : ''}`} />
                    <span>{saving ? 'Đang gửi...' : 'Gửi duyệt đánh giá bổ sung'}</span>
                  </button>
                )}

                {canWithdraw && (
                  <button
                    type="button"
                    onClick={() => setWithdrawModalOpen(true)}
                    disabled={loading || withdrawing}
                    className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 hover:bg-amber-100 transition disabled:opacity-50"
                  >
                    <RotateCcw className={`h-3 w-3 ${withdrawing ? 'animate-spin' : ''}`} />
                    <span>Rút lại về Dự thảo</span>
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={loading || evaluations.length === 0}
              className="inline-flex items-center gap-1 rounded-md border border-gray-300 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-gray-600" />
              <span>Xuất Excel</span>
            </button>

            <button
              type="button"
              onClick={() => loadData(selectedYear)}
              disabled={loading}
              className="rounded-md border border-gray-300 bg-white p-1.5 text-gray-600 hover:bg-gray-50 disabled:opacity-50 transition"
              title="Tải lại dữ liệu"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-blue-700' : ''}`} />
            </button>
          </div>
        </div>

        {/* Kiểm soát trần 20% */}
        <div className="pt-2 border-t border-gray-200">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-gray-700">Hạn mức HTXSNV (tối đa 20% {summary?.scored ? 'số người Hoàn thành tốt' : 'tổng số'}):</span>
              <span className="font-mono font-semibold text-gray-900 tabular-nums">
                {realTimeStats.excellent} / {realTimeStats.capBase} ({realTimeStats.excellentPercentage}%)
              </span>
            </div>

            {realTimeStats.isExceeding ? (
              <span className="inline-flex items-center gap-1 px-1.5 py-0 rounded-sm text-[11px] font-medium bg-rose-100 text-rose-800 border border-rose-300 leading-5">
                <AlertTriangle className="h-3 w-3" /> Vượt trần 20% (tối đa {realTimeStats.maxExcellentAllowed} người)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-1.5 py-0 rounded-sm text-[11px] font-medium bg-gray-100 text-gray-700 border border-gray-300 leading-5">
                <ShieldCheck className="h-3 w-3 text-gray-600" /> Hợp lệ (tối đa {realTimeStats.maxExcellentAllowed} người)
              </span>
            )}
          </div>

          <div className="relative h-2 w-full overflow-hidden rounded-sm bg-gray-100 border border-gray-200">
            <div
              className="absolute top-0 bottom-0 z-10 w-0.5 bg-gray-400"
              style={{ left: '20%' }}
              title="Ngưỡng trần quy định: 20%"
            />
            <div
              className={`h-full transition-all duration-300 ${
                realTimeStats.isExceeding ? 'bg-rose-600' : 'bg-blue-700'
              }`}
              style={{ width: `${Math.min(realTimeStats.excellentPercentage, 100)}%` }}
            />
          </div>

          {realTimeStats.isExceeding && (
            <p className="text-xs text-rose-700 font-medium mt-1 flex items-center gap-1">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              Đơn vị đang đề xuất {realTimeStats.excellent} cán bộ xuất sắc, vượt quy định{' '}
              {realTimeStats.excellent - realTimeStats.maxExcellentAllowed} người. Vui lòng điều chỉnh trước khi nộp!
            </p>
          )}
        </div>
      </div>

      {/* Quy trình 4 trạng thái gọn 1 dòng */}
      <div className="border border-gray-200 bg-white px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-600">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-semibold text-gray-800">Quy trình:</span>
          <span className={!isLocked && !isRejected ? 'font-semibold text-blue-700' : 'text-gray-500'}>
            1. Dự thảo (DRAFT)
          </span>
          <span className="text-gray-300">→</span>
          <span className={isSubmitted ? 'font-semibold text-blue-700' : 'text-gray-500'}>
            2. TCCB thẩm định → Ban Giám hiệu duyệt
          </span>
          <span className="text-gray-300">→</span>
          <span className={isRejected ? 'font-semibold text-rose-700' : 'text-gray-500'}>
            3. Trả về sửa (REJECTED)
          </span>
          <span className="text-gray-300">→</span>
          <span className={isApproved ? 'font-semibold text-gray-900' : 'text-gray-500'}>
            4. Phê duyệt chính thức (APPROVED)
          </span>
        </div>
        <span className="text-[11px] text-gray-400">Chu kỳ năm {selectedYear}</span>
      </div>

      {/* Banner REJECTED */}
      {isRejected && (
        <div className="p-3 border border-rose-300 border-l-4 border-l-rose-700 bg-rose-50/70 text-rose-950 flex items-start gap-3 text-xs">
          <XCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
          <div className="space-y-1 flex-1">
            <div className="font-semibold flex items-center gap-2 flex-wrap">
              <span>{summary?.hrNote?.startsWith('Ban Giám hiệu') ? 'BAN GIÁM HIỆU' : 'PHÒNG TCCB'} ĐÃ TRẢ VỀ BẢNG ĐÁNH GIÁ NĂM {selectedYear}</span>
              <span className="px-1.5 py-0 rounded-sm bg-white border border-rose-300 text-rose-700 text-[10.5px]">
                ĐÃ MỞ KHÓA ĐỂ SỬA
              </span>
            </div>
            <p className="text-gray-800 whitespace-pre-wrap">
              Góp ý: {summary?.hrNote || 'Vui lòng rà soát và điều chỉnh lại kết quả đánh giá theo quy định.'}
            </p>
            {(summary?.hrReviewedByName || summary?.hrReviewedAt) && (
              <p className="text-[11px] text-gray-500">
                Người trả về: <strong>{summary.hrReviewedByName || 'Phòng TCCB'}</strong>
                {summary.hrReviewedAt && ` • ${new Date(summary.hrReviewedAt).toLocaleString('vi-VN')}`}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Banner LOCKED (SUBMITTED / APPROVED) */}
      {isLocked && (
        <div className="p-3 border border-gray-300 border-l-4 border-l-gray-800 bg-white text-gray-800 flex items-start gap-3 text-xs">
          <Lock className="w-4 h-4 text-gray-700 shrink-0 mt-0.5" />
          <div className="space-y-1 flex-1">
            <div className="font-semibold flex items-center gap-2 flex-wrap">
              <span>
                {isApproved
                  ? `KẾT QUẢ THI ĐUA NĂM ${selectedYear} ĐÃ ĐƯỢC PHÊ DUYỆT CHÍNH THỨC`
                  : summary?.status === 'REVIEWED'
                  ? `BẢNG ĐÁNH GIÁ NĂM ${selectedYear} ĐÃ ĐƯỢC TCCB THẨM ĐỊNH (CHỜ BAN GIÁM HIỆU)`
                  : `BẢNG ĐÁNH GIÁ NĂM ${selectedYear} ĐÃ GỬI PHÒNG TCCB (CHỜ THẨM ĐỊNH)`}
              </span>
              <span className="px-1.5 py-0 rounded-sm bg-gray-100 border border-gray-300 text-gray-700 text-[10.5px]">
                CHỈ ĐỌC
              </span>
            </div>
            <p className="text-gray-600">
              {isApproved
                ? 'Kết quả đã được Ban Giám hiệu phê duyệt và đóng băng hoàn toàn.'
                : summary?.status === 'REVIEWED'
                ? 'Phòng TCCB đã thẩm định xong, không rút lại được. Chờ Ban Giám hiệu phê duyệt.'
                : 'Bảng điểm đang khóa để Phòng TCCB thẩm định; có thể bấm "Rút lại về Dự thảo" khi chưa thẩm định.'}
            </p>
            {summary?.hrNote && (
              <div className="mt-1.5 p-2 bg-gray-50 border border-gray-200 text-gray-800">
                <div className="flex items-center gap-1 font-semibold text-gray-700">
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Ghi chú Phòng TCCB:</span>
                </div>
                <p className="whitespace-pre-wrap mt-0.5">{summary.hrNote}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Ghi chú khi đã rút về DRAFT */}
      {!isLocked && !isRejected && summary?.hrNote && (
        <div className="px-3 py-2 border border-gray-300 border-l-4 border-l-blue-700 bg-white text-xs text-gray-800 flex items-center gap-2">
          <MessageSquare className="w-3.5 h-3.5 text-blue-700 shrink-0" />
          <span>
            <strong className="text-gray-900">Ghi chú thẩm định:</strong> {summary.hrNote}
          </span>
        </div>
      )}

      {/* Thanh thống kê inline */}
      <StatsBar
        unknown={Boolean(loadError)}
        items={[
          { label: 'Tổng cán bộ', value: realTimeStats.total, boldValue: true },
          { label: 'Xuất sắc', value: `${realTimeStats.excellent} (${realTimeStats.excellentPercentage}%)` },
          { label: 'Hoàn thành tốt', value: realTimeStats.good },
          { label: 'Hoàn thành', value: realTimeStats.satisfactory },
          {
            label: 'Không HT / Chờ xét',
            value: `${realTimeStats.unsatisfactory} / ${realTimeStats.unrated}`,
            valueClass: realTimeStats.unsatisfactory > 0 ? 'text-rose-700' : 'text-gray-900',
          },
        ]}
      />

      {/* Filter & Search Bar */}
      <div className="border border-gray-200 bg-white px-3 py-2 flex flex-col sm:flex-row items-center justify-between gap-2">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên, mã cán bộ, chức vụ..."
            className="w-full rounded-md border border-gray-300 bg-white py-1 pl-8 pr-3 text-xs text-gray-800 focus:border-blue-700 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 w-full sm:w-auto">
          <span className="text-xs text-gray-500 flex items-center gap-1 mr-1">
            <Filter className="h-3 w-3" /> Lọc:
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
              className={`rounded-md px-2 py-0.5 text-[11.5px] font-medium transition ${
                classificationFilter === chip.key
                  ? 'bg-blue-700 text-white'
                  : 'bg-gray-100 text-gray-700 border border-gray-200 hover:bg-gray-200'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {/* 5. Evaluations Table */}
      <div className={TABLE_CLASSES.wrapper}>
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 gap-2">
            <RefreshCw className="h-5 w-5 animate-spin text-blue-700" />
            <span className="text-xs text-gray-500">
              Đang tải danh sách đánh giá thi đua năm {selectedYear}...
            </span>
          </div>
        ) : loadError ? (
          <LoadError what={`bảng đánh giá năm ${selectedYear}`} message={loadError} />
        ) : filteredList.length === 0 ? (
          <div className="py-12 text-center text-xs text-gray-400">
            Không tìm thấy cán bộ nào phù hợp.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className={TABLE_CLASSES.table}>
              <thead>
                <tr className={TABLE_CLASSES.theadRow}>
                  <th className="px-2.5 py-2 w-12 text-center border-r border-gray-200">STT</th>
                  <th className={TABLE_CLASSES.th}>Cán Bộ</th>
                  <th className={TABLE_CLASSES.th}>Chức Vụ / Học Vị</th>
                  {summary?.scored && <th className={TABLE_CLASSES.th}>Điểm (chung 30 + nhiệm vụ 70)</th>}
                  <th className={TABLE_CLASSES.th}>Xếp Loại</th>
                  <th className={TABLE_CLASSES.th}>Nhận Xét / Đề Xuất</th>
                  <th className={`${TABLE_CLASSES.thLast} w-24 text-center`}>Trạng Thái</th>
                </tr>
              </thead>
              <tbody className={TABLE_CLASSES.tbody}>
                {filteredList.map((item, index) => {
                  const local = localRatings[item.employeeId] || {};
                  const currentClass = local.classification || item.classification || 'UNRATED';
                  const currentNote = local.note !== undefined ? local.note : item.note || '';
                  const isDirty = local.isDirty;
                  const isRowUnratedApproved = isApproved && canSupplement(item);
                  const rowReadOnly = isReadOnlyRow(item);
                  const rowLocked = rowReadOnly || (isLocked && !isRowUnratedApproved);

                  return (
                    <tr
                      key={item.employeeId}
                      className={`hover:bg-gray-50 transition-colors ${
                        isDirty ? 'bg-amber-50/40' : ''
                      }`}
                    >
                      <td className="px-2.5 py-2 text-center text-xs text-gray-500 font-mono tabular-nums border-r border-gray-200">
                        {index + 1}
                      </td>

                      <td className={TABLE_CLASSES.td}>
                        <button
                          type="button"
                          disabled={item.transferredOut}
                          onClick={() => onViewStaffDetail && onViewStaffDetail(item)}
                          className="font-medium text-gray-900 hover:text-blue-700 hover:underline truncate text-left block disabled:text-gray-500 disabled:no-underline disabled:cursor-default"
                          title="Xem toàn văn Sơ yếu lý lịch Mẫu 2C-BNV"
                        >
                          {item.fullName}
                        </button>
                        <span className="font-mono text-[11px] text-gray-500">
                          {item.employeeCode}
                        </span>
                        {(item.transferNote || item.unitLeader) && (
                          <span className="block text-[11px] text-amber-800">
                            {item.transferNote || 'Trưởng đơn vị, do Phòng TCCB xếp loại khi thẩm định'}
                          </span>
                        )}
                      </td>

                      <td className={`${TABLE_CLASSES.td} text-xs`}>
                        <div className="font-medium text-gray-800">{item.currentPosition}</div>
                        <div className="text-[11px] text-gray-500">
                          {item.highestQualification || 'Đại học'} • {item.civilServiceRank || 'Chưa xếp ngạch'}
                        </div>
                      </td>

                      {summary?.scored && (
                        <td className={TABLE_CLASSES.td}>
                          <div className="flex items-center gap-1">
                            {Object.entries(SCORE_LIMITS).map(([field, max]) => (
                              <input
                                key={field}
                                type="number"
                                min="0"
                                max={max}
                                step="0.5"
                                aria-label={`${field === 'generalScore' ? 'Điểm tiêu chí chung' : 'Điểm kết quả nhiệm vụ'} của ${item.fullName}`}
                                placeholder={`/${max}`}
                                value={(rowReadOnly ? item[field] : local[field]) ?? ''}
                                disabled={rowLocked}
                                onChange={(e) => handleScoreChange(item.employeeId, field, e.target.value)}
                                className="w-16 rounded-md border border-gray-300 px-1.5 py-1 text-xs tabular-nums disabled:border-transparent disabled:bg-transparent"
                              />
                            ))}
                            <span className="w-10 text-xs font-semibold tabular-nums">
                              {totalScore(local.generalScore, local.resultScore) ?? '—'}
                            </span>
                          </div>
                        </td>
                      )}

                      <td className={TABLE_CLASSES.td}>
                        <div className="flex items-center gap-1 flex-wrap">
                          {CLASSIFICATION_OPTIONS.map((opt) => {
                            const isSelected = currentClass === opt.key;
                            // Thang điểm: chỉ chọn được mức khớp điểm, hạ xuống Tốt vì tỷ lệ trần, hoặc Không hoàn thành có căn cứ
                            const level = levelOfScore(totalScore(local.generalScore, local.resultScore));
                            const outOfScore = summary?.scored && !rowLocked && opt.key !== level
                              && opt.key !== 'UNSATISFACTORY' && !(level === 'EXCELLENT' && opt.key === 'GOOD');
                            return (
                              <button
                                key={opt.key}
                                type="button"
                                disabled={rowLocked || outOfScore}
                                onClick={() =>
                                  !rowLocked && handleClassificationChange(item.employeeId, opt.key)
                                }
                                className={`rounded-md px-2 py-1 text-[11.5px] font-medium border transition ${
                                  rowLocked
                                    ? isSelected
                                      ? `${opt.activeClass} cursor-default`
                                      : 'border-gray-200 bg-gray-50 text-gray-300 cursor-not-allowed'
                                    : isSelected
                                    ? opt.activeClass
                                    : outOfScore
                                    ? 'border-gray-200 bg-gray-50 text-gray-300 cursor-not-allowed'
                                    : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                                }`}
                                title={rowLocked ? `${opt.fullLabel} (Đã chốt khóa)` : opt.fullLabel}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </td>

                      <td className={TABLE_CLASSES.td}>
                        <input
                          type="text"
                          value={currentNote}
                          disabled={rowLocked}
                          readOnly={rowLocked}
                          onChange={(e) => !rowLocked && handleNoteChange(item.employeeId, e.target.value)}
                          placeholder={rowLocked ? '(Không có ghi chú)' : 'Ghi chú thành tích...'}
                          className={`w-full rounded-md border px-2 py-1 text-xs transition ${
                            rowLocked
                              ? 'border-transparent bg-transparent text-gray-700 cursor-default focus:outline-none'
                              : 'border-gray-300 bg-white text-gray-800 focus:border-blue-700 focus:outline-none'
                          }`}
                        />
                      </td>

                      <td className={`${TABLE_CLASSES.tdLast} text-center`}>
                        {rowReadOnly ? (
                          <span className="inline-block px-1.5 py-0 rounded-sm bg-gray-100 text-[10.5px] font-medium text-gray-700 border border-gray-300 leading-5">
                            {readOnlyRowLabel(item)}
                          </span>
                        ) : rowLocked ? (
                          <span className={`inline-block px-1.5 py-0 rounded-sm text-[10.5px] font-medium border leading-5 ${
                            isApproved
                              ? 'bg-gray-800 text-white border-gray-800'
                              : 'bg-gray-100 text-gray-700 border-gray-300'
                          }`}>
                            {isApproved ? 'Đã duyệt' : 'Đã khóa'}
                          </span>
                        ) : isDirty ? (
                          <span className="inline-block px-1.5 py-0 rounded-sm bg-amber-50 text-[10.5px] font-medium text-amber-800 border border-amber-300 leading-5">
                            Chưa lưu
                          </span>
                        ) : isRowUnratedApproved ? (
                          <span className="inline-block px-1.5 py-0 rounded-sm bg-amber-50 text-[10.5px] font-medium text-amber-800 border border-amber-300 leading-5">
                            {item.status === 'REJECTED' ? 'Bị trả về' : 'Chờ xét (BS)'}
                          </span>
                        ) : currentClass === 'UNRATED' ? (
                          <span className="inline-block px-1.5 py-0 rounded-sm bg-gray-100 text-[10.5px] font-medium text-gray-500 border border-gray-200 leading-5">
                            Chờ xét
                          </span>
                        ) : (
                          <span className="inline-block px-1.5 py-0 rounded-sm bg-gray-100 text-[10.5px] font-medium text-gray-700 border border-gray-300 leading-5">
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

        <div className="flex items-center justify-between border-t border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-500 tabular-nums">
          <div>
            Hiển thị <strong className="text-gray-800">{filteredList.length}</strong> /{' '}
            <strong className="text-gray-800">{evaluations.length}</strong> cán bộ đơn vị
          </div>
          <span className="text-[11px] text-gray-500">
            Dữ liệu lưu độc lập theo năm {selectedYear}
          </span>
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
                  Sau khi nộp, Phòng Tổ chức Cán bộ và Hội đồng Thi đua - Khen thưởng Cấp Cơ Quan sẽ thẩm định dựa trên biên bản họp đơn vị và tổng hợp trình Thủ trưởng Cơ Quan phê duyệt chính thức.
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
      {/* 7. Confirmation Modal: Withdraw from TCCB back to DRAFT */}
      {withdrawModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="relative w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-xl border border-amber-200">
            <div className="flex items-center gap-3 border-b border-amber-100 bg-amber-50/80 px-6 py-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-600 text-white">
                <RotateCcw className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Rút lại bảng đánh giá năm {selectedYear}?
                </h3>
                <p className="text-xs text-slate-500">Chuyển từ Đã nộp về Dự thảo để chỉnh sửa</p>
              </div>
            </div>

            <div className="p-6 space-y-4 text-xs sm:text-sm text-slate-600">
              <p>
                Bảng đánh giá thi đua năm <strong>{selectedYear}</strong> hiện đang chờ Phòng TCCB phê duyệt. Khi rút lại về trạng thái <strong>Dự thảo (DRAFT)</strong>, bạn có thể tiếp tục chỉnh sửa xếp loại, ghi chú và gửi nộp lại sau.
              </p>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setWithdrawModalOpen(false)}
                  disabled={withdrawing}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  onClick={handleWithdrawToDraft}
                  disabled={withdrawing}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700 shadow-xs active:scale-95 transition disabled:opacity-50"
                >
                  <RotateCcw className={`h-3.5 w-3.5 ${withdrawing ? 'animate-spin' : ''}`} />
                  <span>{withdrawing ? 'Đang rút...' : 'Xác nhận rút về Dự thảo'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
