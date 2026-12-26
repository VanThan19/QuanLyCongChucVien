import {
  Award,
  RefreshCw,
  Check,
  X,
  MessageSquare,
  XCircle,
  Lock,
} from 'lucide-react'
import LeaderRatingForm from '../components/LeaderRatingForm'
import {
  LEADER_RATINGS,
} from '@/roles/hr-manager/utils/managerHelpers'

export default function EvaluationDetailModal({
  board,
  selectedYear,
  evalDetailUnit,
  evalDetailData,
  setEvalDetailModalOpen,
  setEvalDetailFilter,
  evalDetailFilter,
  loadingEvalDetail,
  ratingLeaderId,
  handleRateLeader,
  hrEvalNoteInput,
  setHrEvalNoteInput,
  handleSaveHrEvalNote,
  savingEvalNote,
  rejectingUnit,
  handleRejectUnit,
  handleApproveUnit,
  approvingUnitId,
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
      <div className="w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden rounded-md bg-white shadow-xl border border-slate-300">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5 shrink-0">
          <div className="flex items-center gap-3">
            <Award className="w-5 h-5 text-[#1e40af] shrink-0" />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  {board ? 'Phê duyệt' : 'Thẩm định'} thi đua năm {selectedYear} — {evalDetailUnit.unitName}
                </h3>
                <span
                  className={`px-2 py-0.5 rounded-md text-xs font-bold border ${
                    (evalDetailData?.summary?.status || evalDetailUnit.status) === 'APPROVED'
                      ? 'bg-slate-800 text-white border-slate-800'
                      : (evalDetailData?.summary?.status || evalDetailUnit.status) === 'SUBMITTED'
                      ? 'bg-blue-50 text-[#1e40af] border-blue-300'
                      : (evalDetailData?.summary?.status || evalDetailUnit.status) === 'REJECTED'
                      ? 'bg-rose-50 text-rose-700 border-rose-300'
                      : 'bg-slate-100 text-slate-700 border-slate-300'
                  }`}
                >
                  {evalDetailData?.summary?.statusLabel || evalDetailUnit.statusLabel}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Trưởng đơn vị: <strong className="text-slate-700">{evalDetailUnit.leaderName}</strong> • Tổng{' '}
                <strong className="text-slate-700">{evalDetailUnit.totalStaff}</strong> cán bộ •{' '}
                HTXSNV: <strong className={evalDetailUnit.isExceedingLimit ? 'text-rose-700' : 'text-[#1e40af]'}>
                  {evalDetailUnit.excellentCount} ({evalDetailUnit.excellentPercentage}%)
                </strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setEvalDetailModalOpen(false)}
            className="p-1.5 rounded-md text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {/* Filter chips trong Modal */}
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-1.5 flex-wrap text-xs">
              {[
                { key: 'ALL', label: `Tất cả (${evalDetailData?.items?.length || 0})` },
                { key: 'EXCELLENT', label: `Xuất sắc (${evalDetailUnit.excellentCount ?? 0})` },
                { key: 'GOOD', label: `Tốt (${evalDetailUnit.goodCount ?? 0})` },
                { key: 'SATISFACTORY', label: `Hoàn thành (${evalDetailUnit.satisfactoryCount ?? 0})` },
                { key: 'UNSATISFACTORY', label: `Không HT (${evalDetailUnit.unsatisfactoryCount ?? 0})` },
                { key: 'UNRATED', label: `Chưa xét (${evalDetailUnit.unratedCount ?? 0})` },
              ].map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => setEvalDetailFilter(chip.key)}
                  className={`px-2.5 py-1 rounded font-semibold transition ${
                    evalDetailFilter === chip.key
                      ? 'bg-[#1e40af] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>

          {/* Bảng chi tiết từng cán bộ */}
          {loadingEvalDetail ? (
            <div className="py-12 text-center text-slate-400 flex flex-col items-center gap-2">
              <RefreshCw className="w-6 h-6 animate-spin text-[#1e40af]" />
              <p className="text-xs">Đang tải danh sách cán bộ của đơn vị...</p>
            </div>
          ) : (
            <div className="rounded-md border border-slate-300 overflow-hidden">
              <div className="max-h-72 overflow-y-auto">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead className="sticky top-0 bg-slate-100 border-b border-slate-300 text-slate-700 font-bold uppercase text-xs">
                    <tr className="divide-x divide-slate-200">
                      <th className="py-2 px-3 w-12 text-center">STT</th>
                      <th className="py-2 px-3">Cán bộ</th>
                      <th className="py-2 px-3">Chức vụ / ngạch</th>
                      <th className="py-2 px-3 text-center">Điểm / xếp loại</th>
                      <th className="py-2 px-3">Nhận xét / đề xuất đơn vị</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {(evalDetailData?.items || [])
                      .filter((item) => evalDetailFilter === 'ALL' || (item.classification || 'UNRATED') === evalDetailFilter)
                      .map((item, idx) => {
                        const isRated = Boolean(item.classification) && item.classification !== 'UNRATED'
                        const canRateLeader =
                          board &&
                          item.unitLeader &&
                          ['SUBMITTED', 'REVIEWED', 'APPROVED'].includes(evalDetailData?.summary?.status) &&
                          !(item.status === 'APPROVED' && isRated)
                        return (
                        <tr key={item.employeeId} className="hover:bg-slate-50 divide-x divide-slate-200">
                          <td className="py-2 px-3 text-center font-mono text-xs text-slate-500">{idx + 1}</td>
                          <td className="py-2 px-3">
                            <div className="font-semibold text-slate-900">{item.fullName}</div>
                            <div className="font-mono text-xs text-slate-500">{item.employeeCode}</div>
                            {(item.transferNote || item.unitLeader) && (
                              <div className="text-xs text-amber-800">
                                {item.transferNote || 'Trưởng đơn vị, do Phòng TCCB xếp loại'}
                              </div>
                            )}
                          </td>
                          <td className="py-2 px-3 text-xs">
                            <div className="font-medium text-slate-800">{item.currentPosition}</div>
                            <div className="text-xs text-slate-500">{item.civilServiceRank}</div>
                          </td>
                          <td className="py-2 px-3 text-center">
                            {canRateLeader && evalDetailData?.summary?.scored ? (
                              <LeaderRatingForm
                                key={`${item.employeeId}-${item.evaluatedAt || ''}`}
                                item={item}
                                options={LEADER_RATINGS}
                                disabled={ratingLeaderId === item.employeeId}
                                onSave={handleRateLeader}
                              />
                            ) : canRateLeader ? (
                              <select
                                aria-label={`Xếp loại ${item.fullName}`}
                                value={isRated ? item.classification : ''}
                                disabled={ratingLeaderId === item.employeeId}
                                onChange={(e) => handleRateLeader(item, e.target.value)}
                                className="w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 focus:border-[#1e40af] outline-none disabled:opacity-50"
                              >
                                <option value="" disabled>Chọn xếp loại</option>
                                {LEADER_RATINGS.map((option) => (
                                  <option key={option.value} value={option.value}>{option.label}</option>
                                ))}
                              </select>
                            ) : (
                            <span
                              className={`inline-block px-2 py-0.5 rounded-md font-bold text-xs border ${
                                item.classification === 'EXCELLENT'
                                  ? 'bg-blue-50 text-[#1e40af] border-blue-300'
                                  : item.classification === 'GOOD'
                                  ? 'bg-slate-100 text-slate-800 border-slate-300'
                                  : item.classification === 'SATISFACTORY'
                                  ? 'bg-amber-50 text-amber-800 border-amber-300'
                                  : item.classification === 'UNSATISFACTORY'
                                  ? 'bg-rose-50 text-rose-700 border-rose-300'
                                  : 'bg-slate-50 text-slate-500 border-slate-200'
                              }`}
                            >
                              {item.classificationLabel || 'Chưa đánh giá'}
                              {item.generalScore != null && ` · ${Number(item.generalScore) + Number(item.resultScore)} điểm`}
                            </span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-xs text-slate-700">
                            {item.note ? (
                              <span>{item.note}</span>
                            ) : (
                              <span className="italic text-slate-400">Không có ghi chú</span>
                            )}
                          </td>
                        </tr>
                        )
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {['SUBMITTED', 'REVIEWED', 'APPROVED'].includes(evalDetailData?.summary?.status) &&
            evalDetailData.items?.some((item) => item.unitLeader && (item.classification || 'UNRATED') === 'UNRATED') && (
            <p className="text-xs text-amber-900 bg-amber-50 border border-amber-300 rounded-md p-3">
              {board
                ? 'Trưởng đơn vị chưa có xếp loại, vui lòng chấm ở cột "Điểm / xếp loại".'
                : 'Trưởng đơn vị chưa có xếp loại. Ban Giám hiệu là người xếp loại trưởng đơn vị.'}
            </p>
          )}

          {/* Khu vực Thẩm định & Ghi chú của Phòng TCCB */}
          {(() => {
            const currentStatus = evalDetailData?.summary?.status || evalDetailUnit.status
            const isUnitApproved = currentStatus === 'APPROVED'
            const isUnitSubmitted = board ? Boolean(evalDetailUnit.awaitingBoard) : currentStatus === 'SUBMITTED'
            const isUnitDraft = currentStatus === 'DRAFT'

            return (
              <div className="rounded-md border border-slate-300 bg-slate-50 p-4 space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                    <MessageSquare className="w-4 h-4 text-[#1e40af]" />
                    <span>{board ? 'Lý do trả về của Ban Giám hiệu' : 'Ý kiến thẩm định / Ghi chú hoặc Lý do trả về của Phòng TCCB'}</span>
                  </div>
                  {isUnitApproved && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-white bg-slate-800 px-2 py-0.5 rounded">
                      <Lock className="w-3 h-3" /> Đã phê duyệt & Đóng băng hoàn toàn
                    </span>
                  )}
                </div>

                {isUnitDraft ? (
                  <p className="text-xs text-amber-900 bg-amber-50 border border-amber-300 rounded-md p-3">
                    Đơn vị đang ở trạng thái <strong>Dự thảo</strong> và chưa gửi nộp lên Phòng TCCB. Sau khi đơn vị nộp, Phòng TCCB có thể xem ghi chú, trả về hoặc phê duyệt chính thức.
                  </p>
                ) : isUnitApproved ? (
                  <div className="text-xs text-slate-700 bg-white rounded-md border border-slate-300 p-3">
                    <p className="font-semibold text-slate-900 mb-1">Hồ sơ đã được phê duyệt chính thức:</p>
                    <p className="whitespace-pre-wrap">{evalDetailData?.summary?.hrNote || 'Không có ghi chú bổ sung.'}</p>
                  </div>
                ) : (
                  <>
                    <textarea
                      rows={3}
                      value={hrEvalNoteInput}
                      onChange={(e) => setHrEvalNoteInput(e.target.value)}
                      placeholder={board ? 'Nêu rõ lý do và yêu cầu chỉnh sửa nếu trả về đơn vị...' : 'Nhập ghi chú góp ý (nếu giữ trạng thái Chờ duyệt) hoặc nêu rõ lý do + yêu cầu chỉnh sửa (nếu bấm Trả về đơn vị)...'}
                      className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs sm:text-[13px] text-slate-800 focus:border-[#1e40af] focus:ring-1 focus:ring-[#1e40af] outline-none"
                    />
                    <div className="flex items-center justify-between flex-wrap gap-2 pt-1">
                      <p className="text-xs text-slate-500">
                        {board ? '* "Trả về đơn vị" mở khóa để đơn vị sửa và nộp lại.' : '* "Lưu ghi chú" giữ trạng thái chờ; "Trả về đơn vị" mở khóa để đơn vị sửa và nộp lại.'}
                      </p>
                      <div className="flex items-center gap-2 flex-wrap">
                        {!board && (
                        <button
                          type="button"
                          onClick={handleSaveHrEvalNote}
                          disabled={savingEvalNote || rejectingUnit}
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition disabled:opacity-50"
                        >
                          <MessageSquare className="w-3.5 h-3.5 text-[#1e40af]" />
                          <span>{savingEvalNote ? 'Đang lưu...' : 'Lưu ghi chú TCCB'}</span>
                        </button>
                        )}

                        {isUnitSubmitted && (
                          <>
                            <button
                              type="button"
                              onClick={handleRejectUnit}
                              disabled={rejectingUnit || savingEvalNote}
                              className="inline-flex items-center gap-1.5 rounded-md bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800 transition disabled:opacity-50"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>{rejectingUnit ? 'Đang trả về...' : 'Trả về đơn vị'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleApproveUnit(evalDetailUnit.unitId)}
                              disabled={evalDetailUnit.isExceedingLimit || approvingUnitId === evalDetailUnit.unitId}
                              className="inline-flex items-center gap-1.5 rounded-md bg-[#1e40af] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1e3a8a] transition disabled:opacity-50"
                            >
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                              <span>{approvingUnitId === evalDetailUnit.unitId ? 'Đang duyệt...' : board ? 'Phê duyệt' : 'Thẩm định đạt'}</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            )
          })()}
        </div>
      </div>
    </div>
  )
}
