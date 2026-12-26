import { useEffect, useState, useCallback } from 'react';
import {
  Sparkles, Cpu, Clock,
  AlertTriangle, CheckCircle2, FileDown, Printer,
  RefreshCw, TrendingUp, FileText
} from 'lucide-react';
import { useAuth } from '@/shared/auth/useAuth';
import { useToast } from '@/shared/toast/ToastContext';
import LoadError from '@/shared/components/LoadError';
import { currentYear, evaluationYears } from '@/shared/data/evaluationYears';
import { formatDate } from '@/roles/employee/data/positionHistory';
import { fetchUnitExecutiveReport } from '../api/aiExecutiveApi';

export default function UnitAiReportTab() {
  const { token } = useAuth();
  const toast = useToast();

  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const loadReport = useCallback(async (year, signal) => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await fetchUnitExecutiveReport(year, token, signal);
      setReportData(data);
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setReportData(null);
        setLoadError(err?.message || 'Lỗi máy chủ');
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    const controller = new AbortController();
    loadReport(selectedYear, controller.signal);
    return () => controller.abort();
  }, [selectedYear, loadReport]);

  const handleExportWord = () => {
    if (!reportData?.generatedReportMarkdown) return;
    try {
      const title = `Bao_Cao_Tong_Ket_Don_Vi_${reportData.unitName ? reportData.unitName.replace(/\s+/g, '_') : 'DonVi'}_${selectedYear}.doc`;
      const htmlContent = `
        <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
        <head>
          <meta charset="utf-8">
          <title>${title}</title>
          <style>
            body { font-family: 'Times New Roman', Times, serif; font-size: 13pt; line-height: 1.5; margin: 2cm 2cm 2cm 2.5cm; }
            h1, h2, h3 { text-align: center; }
            p { text-align: justify; text-indent: 1cm; margin: 6pt 0; }
          </style>
        </head>
        <body>
          <div style="white-space: pre-wrap; font-family: 'Times New Roman', serif; font-size: 13pt;">
            ${reportData.generatedReportMarkdown.replace(/\n/g, '<br/>')}
          </div>
        </body>
        </html>
      `;
      const blob = new Blob([htmlContent], { type: 'application/msword;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = title;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success('Đã xuất Báo cáo Đơn vị ra file Word (.doc) thành công!');
    } catch (err) {
      toast.error('Không thể xuất file Word: ' + err.message);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* 1. Header Toolbar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white shadow-md shadow-indigo-500/20">
              <Cpu className="h-6 w-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900">
                  Báo cáo đơn vị theo mẫu
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2.5 py-0.5 text-xs font-bold text-purple-700 border border-purple-200">
                  <AlertTriangle className="h-3 w-3" /> Nhận định mẫu
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Tổng hợp số liệu cán bộ, dự báo nghỉ hưu và tạo bản nháp báo cáo tổng kết đơn vị
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 mr-2">
              <span className="text-xs font-semibold text-slate-500">Năm báo cáo:</span>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-800 shadow-2xs focus:border-purple-500 focus:outline-hidden"
              >
                {evaluationYears().map((year) => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleExportWord}
              disabled={loading || !reportData}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 active:scale-95 disabled:opacity-50 transition"
              title="Xuất văn bản báo cáo hành chính ra file Word"
            >
              <FileDown className="h-4 w-4" />
              <span>Xuất Báo Cáo Word (.doc)</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              disabled={loading || !reportData}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 active:scale-95 disabled:opacity-50 transition"
            >
              <Printer className="h-4 w-4 text-slate-500" />
              <span>In Báo Cáo</span>
            </button>

            <button
              type="button"
              onClick={() => loadReport(selectedYear)}
              disabled={loading}
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-50 transition"
              title="Phân tích lại dữ liệu mới nhất"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-purple-600' : ''}`} />
            </button>
          </div>
        </div>

        <p className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
          Các con số được tính từ hồ sơ của đơn vị. Phần nhận định, nhãn đánh giá và khuyến nghị là văn bản mẫu soạn
          sẵn, chưa có AI phân tích. Cần kiểm tra và sửa lại trước khi dùng.
        </p>

        {/* Executive Summary Box */}
        {reportData && (
          <div className="mt-4 rounded-xl bg-purple-50/60 p-4 border border-purple-100 text-xs text-purple-900 leading-relaxed flex items-start gap-3">
            <Sparkles className="h-5 w-5 text-purple-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold block mb-0.5 text-purple-950">Nhận định tổng thể (văn bản mẫu):</span>
              <p className="text-purple-800">{reportData.executiveSummary}</p>
            </div>
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3 bg-white rounded-2xl border border-slate-200">
          <RefreshCw className="h-8 w-8 animate-spin text-purple-600" />
          <span className="text-sm font-semibold text-slate-600">
            Đang tổng hợp số liệu của đơn vị...
          </span>
        </div>
      ) : reportData ? (
        <>
          {/* 2. 4 Top KPI Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:gap-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Trình Độ Tiến Sĩ</span>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                  Vượt chuẩn KĐCL
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-black text-slate-900">{reportData.doctorCount}</span>
                <span className="text-xs font-bold text-emerald-600">({reportData.doctorPercentage}%)</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Chuẩn ĐH tối thiểu: 35%</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Trình Độ Thạc Sĩ</span>
                <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 border border-blue-200">
                  Lực lượng chính
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-black text-slate-900">{reportData.masterCount}</span>
                <span className="text-xs font-bold text-blue-600">({reportData.masterPercentage}%)</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Đang hoàn thiện NCS</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Tỷ Lệ Đảng Viên</span>
                <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 border border-rose-200">
                  Nòng cốt chính trị
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-black text-slate-900">{reportData.partyMemberCount}</span>
                <span className="text-xs font-bold text-rose-600">({reportData.partyMemberPercentage}%)</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Chi bộ Khoa vững mạnh</p>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-amber-800">Dự Báo Nghỉ Hưu (1-3 năm)</span>
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                  Cần tuyển kế cận
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-black text-amber-900">{reportData.retiringSoonCount}</span>
                <span className="text-xs text-amber-700">cán bộ</span>
              </div>
              <p className="text-[11px] text-amber-600 mt-1">Lộ trình hưu trí {currentYear()}-{currentYear() + 2}</p>
            </div>
          </div>

          {/* 3. Retirement Wave Warning Table */}
          {reportData.retiringSoonStaff && reportData.retiringSoonStaff.length > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-white overflow-hidden shadow-xs">
              <div className="bg-amber-50/70 px-5 py-3.5 border-b border-amber-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-amber-700" />
                  <h3 className="text-xs font-bold text-amber-900 uppercase tracking-wider">
                    Dự Báo Làn Sóng Hưu Trí Của Đơn Vị (Cần Lên Kế Hoạch Bổ Nhiệm & Tuyển Dụng)
                  </h3>
                </div>
                <span className="text-xs font-medium text-amber-700">
                  Tuổi nghỉ hưu tăng dần theo NĐ 135/2020/NĐ-CP
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-100">
                    <tr>
                      <th className="py-2.5 px-4">Mã CB</th>
                      <th className="py-2.5 px-4">Họ và Tên</th>
                      <th className="py-2.5 px-4">Chức vụ hiện tại</th>
                      <th className="py-2.5 px-4">Năm sinh</th>
                      <th className="py-2.5 px-4">Ngày nghỉ hưu</th>
                      <th className="py-2.5 px-4">Thời gian còn lại</th>
                      <th className="py-2.5 px-4 text-right">Khuyến nghị (mẫu)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {reportData.retiringSoonStaff.map((staff) => (
                      <tr key={staff.employeeId} className="hover:bg-amber-50/30">
                        <td className="py-3 px-4 font-mono font-semibold text-slate-700">{staff.employeeCode}</td>
                        <td className="py-3 px-4 font-bold text-slate-900">{staff.fullName}</td>
                        <td className="py-3 px-4 text-slate-600">{staff.currentPosition}</td>
                        <td className="py-3 px-4 text-slate-600">{staff.birthYear}</td>
                        <td className="py-3 px-4 font-bold text-amber-900">{formatDate(staff.retirementDate)}</td>
                        <td className="py-3 px-4">
                          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                            {staff.timeLeftLabel}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right text-slate-600 font-medium">
                          Quy hoạch Trưởng bộ môn kế cận
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 4. Strategic Advisory Cards (Strengths, Risks, Recommendations) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Strengths */}
            <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs space-y-3">
              <div className="flex items-center gap-2 border-b border-emerald-100 pb-2.5 text-emerald-800">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider">Điểm Mạnh Nổi Bật</h3>
              </div>
              <ul className="space-y-2 text-xs text-slate-700">
                {reportData.strengths?.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0 mt-1.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Risks */}
            <div className="rounded-2xl border border-rose-200 bg-white p-5 shadow-xs space-y-3">
              <div className="flex items-center gap-2 border-b border-rose-100 pb-2.5 text-rose-800">
                <AlertTriangle className="h-5 w-5 text-rose-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider">Thách Thức & Rủi Ro</h3>
              </div>
              <ul className="space-y-2 text-xs text-slate-700">
                {reportData.risksAndChallenges?.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-rose-500 shrink-0 mt-1.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Recommendations */}
            <div className="rounded-2xl border border-purple-200 bg-white p-5 shadow-xs space-y-3">
              <div className="flex items-center gap-2 border-b border-purple-100 pb-2.5 text-purple-800">
                <TrendingUp className="h-5 w-5 text-purple-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider">Khuyến Nghị Hành Động</h3>
              </div>
              <ul className="space-y-2 text-xs text-slate-700">
                {reportData.strategicRecommendations?.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-purple-500 shrink-0 mt-1.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* 5. Full Official Executive Report (A4 Document Format) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div className="flex items-center gap-2.5">
                <FileText className="h-5 w-5 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Văn Bản Báo Cáo Tổng Kết Đơn Vị (Chuẩn Thể Thức NĐ 30/2020/NĐ-CP)
                </h3>
              </div>
              <button
                type="button"
                onClick={handleExportWord}
                className="text-xs font-semibold text-blue-600 hover:text-blue-800 transition flex items-center gap-1"
              >
                <FileDown className="h-4 w-4" /> Tải về (.doc)
              </button>
            </div>

            <div className="rounded-xl bg-slate-50/80 p-6 sm:p-8 border border-slate-200/80 font-serif text-slate-800 text-sm leading-relaxed whitespace-pre-wrap">
              {reportData.generatedReportMarkdown}
            </div>
          </div>
        </>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white">
          <LoadError what={`báo cáo năm ${selectedYear}`} message={loadError || 'Máy chủ không trả về dữ liệu.'} />
        </div>
      )}
    </div>
  );
}

