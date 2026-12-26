import {
  Award,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Eye,
  RefreshCw,
  Check,
  Shield,
  Download,
} from 'lucide-react'
import LoadError from '@/shared/components/LoadError'
import { evaluationYears } from '@/shared/data/evaluationYears'

export default function EvaluationsTab({
  board,
  evaluationData,
  selectedYear,
  setSelectedYear,
  handleExportEvaluationReport,
  loadingEvaluations,
  handleApproveAll,
  approvingAll,
  evaluationsError,
  handleOpenUnitEvalDetail,
  handleApproveUnit,
  approvingUnitId,
}) {
  return (
    <div className="space-y-3">
      <div className="border border-gray-200 bg-white px-4 py-2.5 flex flex-col md:flex-row md:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <Award className="w-4 h-4 text-gray-500 shrink-0" />
          <div>
            <h3 className="font-semibold text-gray-900 text-[13px]">
              Hội đồng thi đua cấp cơ quan — {board ? 'Phê duyệt' : 'Thẩm định'} kết quả đánh giá
            </h3>
            <p className="text-xs text-gray-500">
              {evaluationData?.scored
                ? 'Thang 100 điểm theo NĐ 233/2026 và NĐ 335/2025: số Hoàn thành xuất sắc nhiệm vụ (HTXSNV) không quá 20% số người Hoàn thành tốt.'
                : 'Căn cứ Nghị định 90/2020/NĐ-CP: Tỷ lệ Hoàn thành xuất sắc nhiệm vụ (HTXSNV) không vượt quá 20% tổng số cán bộ.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 text-xs font-medium text-gray-600">
            <span>Năm:</span>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="px-2.5 py-1 bg-white border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-700 outline-none text-xs font-semibold text-gray-800"
            >
              {evaluationYears().map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={handleExportEvaluationReport}
            disabled={loadingEvaluations || !(evaluationData?.unitItems?.length || evaluationData?.units?.length)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 rounded-md text-xs font-medium transition disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5 text-gray-600" />
            <span>Xuất báo cáo</span>
          </button>

          <button
            onClick={handleApproveAll}
            disabled={approvingAll || loadingEvaluations || Boolean(evaluationsError)}
            className="px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white rounded-md text-xs font-medium transition flex items-center gap-1.5 disabled:opacity-50"
          >
            {approvingAll ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5" />
            )}
            {board ? 'Phê duyệt tất cả đơn vị hợp lệ' : 'Thẩm định tất cả đơn vị hợp lệ'}
          </button>
        </div>
      </div>

      {/* Banner Kiểm Soát Trần 20% */}
      {evaluationData && (
        <div
          className={`px-3.5 py-2 border border-l-4 flex items-center gap-2.5 text-xs ${
            (evaluationData.exceedingLimitCount || evaluationData.totalViolatingUnits) > 0
              ? 'bg-rose-50/70 border-rose-200 border-l-rose-700 text-rose-900'
              : 'bg-white border-gray-200 border-l-gray-500 text-gray-800'
          }`}
        >
          {(evaluationData.exceedingLimitCount || evaluationData.totalViolatingUnits) > 0 ? (
            <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0" />
          ) : (
            <Shield className="w-4 h-4 text-gray-600 shrink-0" />
          )}
          <div>
            <span className="font-semibold">
              {(evaluationData.exceedingLimitCount || evaluationData.totalViolatingUnits) > 0
                ? `CẢNH BÁO: Phát hiện ${evaluationData.exceedingLimitCount || evaluationData.totalViolatingUnits} đơn vị vượt trần 20% HTXSNV. `
                : 'TUÂN THỦ QUY ĐỊNH: Tất cả các đơn vị đều đảm bảo tỷ lệ HTXSNV ≤ 20% quy định. '}
            </span>
            <span className="text-gray-600">
              {(evaluationData.exceedingLimitCount || evaluationData.totalViolatingUnits) > 0
                ? 'Cần trả về để đơn vị điều chỉnh trước khi duyệt.'
                : 'Đơn vị đã nộp có thể tiến hành thẩm định và ký duyệt cấp cơ quan.'}
            </span>
          </div>
        </div>
      )}

      {/* Bảng tổng hợp thi đua */}
      <div className="bg-white border border-gray-200 overflow-hidden">
        {loadingEvaluations ? (
          <div className="py-12 text-center text-gray-400 flex flex-col items-center justify-center gap-2">
            <RefreshCw className="w-5 h-5 animate-spin text-blue-700" />
            <p className="text-xs">Đang tải bảng tổng hợp thi đua 10 đơn vị...</p>
          </div>
        ) : evaluationsError ? (
          <LoadError what={`bảng thi đua năm ${selectedYear}`} message={evaluationsError} />
        ) : !evaluationData ? (
          <div className="py-12 text-center text-xs text-gray-400">
            Không có dữ liệu thi đua cho năm {selectedYear}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-gray-100 text-gray-700 text-xs font-medium uppercase tracking-wide border-b border-gray-300">
                  <th className="px-3 py-2 border-r border-gray-200">Đơn vị / trưởng ĐV</th>
                  <th className="px-2.5 py-2 text-right border-r border-gray-200">Tổng</th>
                  <th className="px-2.5 py-2 text-right border-r border-gray-200">Đã xét</th>
                  <th className="px-2.5 py-2 text-right bg-gray-200/60 border-r border-gray-200">Xuất sắc (≤20%)</th>
                  <th className="px-2.5 py-2 text-right border-r border-gray-200">Tốt</th>
                  <th className="px-2.5 py-2 text-right border-r border-gray-200">Hoàn thành</th>
                  <th className="px-2.5 py-2 text-right border-r border-gray-200">KHT</th>
                  <th className="px-2.5 py-2 text-right border-r border-gray-200">Chờ xét</th>
                  <th className="px-3 py-2 text-center border-r border-gray-200">Trần 20%</th>
                  <th className="px-3 py-2 text-center border-r border-gray-200">Trạng thái</th>
                  <th className="px-3 py-2 text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {(evaluationData.unitItems || evaluationData.units || []).map((u) => {
                  const total = u.totalStaff ?? u.totalEmployees ?? 0
                  const evaluated = u.unratedCount !== undefined ? (total - u.unratedCount) : (u.evaluatedCount ?? 0)
                  const unrated = u.unratedCount ?? Math.max(0, total - evaluated)
                  const excPct = u.excellentPercentage ?? u.excellentRatio ?? 0
                  const isExceeding = u.isExceedingLimit ?? u.exceedingLimit ?? u.violatingCap ?? false
                  const isApproved = u.status === 'APPROVED' || u.approvedByHr === true
                  const isSubmitted = board ? Boolean(u.awaitingBoard) : u.status === 'SUBMITTED'
                  const isReviewed = u.status === 'REVIEWED'
                  const isRejected = u.status === 'REJECTED'

                  return (
                    <tr
                      key={u.unitId}
                      className={`hover:bg-gray-50 transition-colors ${
                        isExceeding ? 'bg-rose-50/40' : ''
                      }`}
                    >
                      <td className="px-3 py-2 border-r border-gray-200">
                        <div className="font-medium text-gray-900 leading-tight">{u.unitName}</div>
                        <div className="flex items-center gap-1 mt-0.5 text-xs text-gray-500">
                          <span className="font-mono font-medium text-gray-600">{u.unitCode || `DV${String(u.unitId).padStart(2, '0')}`}</span>
                          <span>•</span>
                          <span className={u.missingLeader ? 'font-medium text-rose-700' : ''}>{u.leaderName || 'Trưởng đơn vị'}</span>
                        </div>
                        {u.missingLeader && (
                          <div className="mt-0.5 text-xs text-rose-700">
                            Không ai chấm được đơn vị này. Nhờ Quản trị hệ thống gán vai trò Trưởng đơn vị.
                          </div>
                        )}
                        {u.viewerIsLeader && (
                          <div className="mt-0.5 text-xs text-amber-800">
                            Bạn là Trưởng đơn vị này nên không tự xếp loại được. Ban Giám hiệu sẽ xếp loại.
                          </div>
                        )}
                      </td>
                      <td className="px-2.5 py-2 text-right font-semibold text-gray-800 tabular-nums border-r border-gray-200">
                        {total}
                      </td>
                      <td className="px-2.5 py-2 text-right tabular-nums text-gray-700 border-r border-gray-200">
                        <span className="font-medium">{evaluated}</span>
                        <span className="text-xs text-gray-400">/{total}</span>
                      </td>
                      <td className="px-2.5 py-2 text-right bg-gray-50/80 tabular-nums border-r border-gray-200">
                        <span className={`font-semibold ${isExceeding ? 'text-rose-700' : 'text-gray-900'}`}>
                          {u.excellentCount ?? 0}
                        </span>
                        <span className="text-xs text-gray-500 ml-1">({excPct}%)</span>
                      </td>
                      <td className="px-2.5 py-2 text-right text-gray-800 tabular-nums border-r border-gray-200">
                        {u.goodCount ?? 0}
                      </td>
                      <td className="px-2.5 py-2 text-right text-gray-800 tabular-nums border-r border-gray-200">
                        {u.satisfactoryCount ?? 0}
                      </td>
                      <td className="px-2.5 py-2 text-right text-gray-800 tabular-nums border-r border-gray-200">
                        {u.unsatisfactoryCount ?? 0}
                      </td>
                      <td className="px-2.5 py-2 text-right text-gray-500 tabular-nums border-r border-gray-200">
                        {unrated}
                      </td>
                      <td className="px-3 py-2 text-center border-r border-gray-200">
                        {isExceeding ? (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0 rounded-md text-xs font-medium bg-rose-100 text-rose-800 border border-rose-300 leading-5">
                            <AlertTriangle className="w-3 h-3" /> Vượt ({excPct}%)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0 rounded-md text-xs font-medium bg-gray-100 text-gray-700 border border-gray-300 leading-5">
                            <Check className="w-3 h-3 text-gray-600" /> Hợp lệ
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-center border-r border-gray-200">
                        <div className="flex flex-col items-center gap-0.5">
                          <span
                            className={`inline-block px-1.5 py-0 rounded-md text-xs font-medium border whitespace-nowrap leading-5 ${
                              isApproved
                                ? 'bg-gray-800 text-white border-gray-800'
                                : isSubmitted || isReviewed
                                ? 'bg-amber-50 text-amber-800 border-amber-300'
                                : isRejected
                                ? 'bg-rose-50 text-rose-700 border-rose-300'
                                : 'bg-gray-100 text-gray-600 border-gray-300'
                            }`}
                          >
                            {isApproved
                              ? 'ĐÃ PHÊ DUYỆT'
                              : isReviewed
                              ? 'CHỜ BGH DUYỆT'
                              : u.status === 'SUBMITTED'
                              ? 'CHỜ TCCB THẨM ĐỊNH'
                              : isRejected
                              ? 'TRẢ VỀ SỬA'
                              : 'DỰ THẢO'}
                          </span>
                          {u.hrNote && (
                            <span
                              className="text-xs text-gray-500 italic max-w-[140px] truncate"
                              title={u.hrNote}
                            >
                              "{u.hrNote}"
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-2 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenUnitEvalDetail(u)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 hover:text-blue-700 transition"
                            title="Xem danh sách chi tiết cán bộ, ghi chú hoặc trả về đơn vị"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Chi tiết</span>
                          </button>

                          <button
                            onClick={() => handleApproveUnit(u.unitId)}
                            disabled={isApproved || isExceeding || approvingUnitId === u.unitId || !isSubmitted}
                            title={
                              isApproved
                                ? 'Đã phê duyệt chính thức'
                                : !isSubmitted
                                ? board ? 'Chỉ duyệt được đơn vị Phòng TCCB đã thẩm định' : 'Chỉ thẩm định được đơn vị đang chờ'
                                : isExceeding
                                ? 'Đơn vị vượt trần 20%, hãy trả về để chỉnh sửa'
                                : 'Phê duyệt chính thức cấp cơ quan'
                            }
                            className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
                              isApproved || !isSubmitted || isExceeding
                                ? 'text-gray-400 bg-gray-100 border border-gray-200 cursor-not-allowed'
                                : 'text-white bg-blue-700 hover:bg-blue-800'
                            }`}
                          >
                            {approvingUnitId === u.unitId
                              ? 'Đang duyệt...'
                              : isApproved
                              ? 'Đã duyệt'
                              : board
                              ? 'Duyệt'
                              : isReviewed
                              ? 'Đã thẩm định'
                              : 'Thẩm định'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
