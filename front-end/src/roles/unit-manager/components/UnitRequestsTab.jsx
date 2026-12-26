import {
  X,
  RefreshCw,
  Check,
  ArrowRight,
} from 'lucide-react'
import LoadError from '@/shared/components/LoadError'
import { TABLE_CLASSES } from '@/shared/components/DataTable'
import { formatDateTime } from '@/shared/utils/date'

export default function UnitRequestsTab({
  unitRequests,
  pendingRequestsCount,
  setRequestStatusFilter,
  requestStatusFilter,
  loadingRequests,
  requestsError,
  filteredRequests,
  parseChanges,
  handleOpenRequestDetail,
  isRequestTccbExclusive,
  handleOpenReviewModal,
}) {
  return (
    <div className="space-y-2.5">
      <div className="border border-gray-200 bg-white px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs font-semibold text-gray-700 mr-1">Trạng thái:</span>
          {[
            { id: 'ALL', label: `Tất cả (${unitRequests.length})` },
            { id: 'PENDING', label: `Chờ duyệt (${pendingRequestsCount})` },
            { id: 'APPROVED', label: 'Đã duyệt' },
            { id: 'REJECTED', label: 'Đã từ chối' }
          ].map(item => (
            <button
              key={item.id}
              onClick={() => setRequestStatusFilter(item.id)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
                requestStatusFilter === item.id
                  ? 'bg-blue-700 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <span className="text-xs text-gray-500">
          Thẩm quyền: <span className="font-medium text-gray-700">Trưởng đơn vị xác nhận bước 1</span>
        </span>
      </div>

      <div className={TABLE_CLASSES.wrapper}>
        {loadingRequests ? (
          <div className="py-12 text-center">
            <RefreshCw className="mx-auto h-5 w-5 animate-spin text-blue-700 mb-2" />
            <p className="text-xs text-gray-500">Đang kiểm tra danh sách yêu cầu cập nhật hồ sơ...</p>
          </div>
        ) : requestsError ? (
          <LoadError what="yêu cầu cập nhật hồ sơ" message={requestsError} />
        ) : filteredRequests.length === 0 ? (
          <div className="py-12 text-center text-xs text-gray-400">
            Không có yêu cầu nào cần xử lý.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className={TABLE_CLASSES.table}>
              <thead>
                <tr className={TABLE_CLASSES.theadRow}>
                  <th className={`${TABLE_CLASSES.th} w-14 text-center`}>Mã YC</th>
                  <th className={TABLE_CLASSES.th}>Cán bộ đề nghị</th>
                  <th className={TABLE_CLASSES.th}>Nội dung đề xuất</th>
                  <th className={TABLE_CLASSES.th}>Đối chiếu (cũ → Mới)</th>
                  <th className={`${TABLE_CLASSES.th} text-center`}>Trạng thái</th>
                  <th className={`${TABLE_CLASSES.thLast} text-center`}>Thao tác</th>
                </tr>
              </thead>
              <tbody className={TABLE_CLASSES.tbody}>
                {filteredRequests.map((req) => {
                  const changes = parseChanges(req.requestedChanges);
                  const isPending = req.requestStatus === 'PENDING';
                  const isApproved = req.requestStatus === 'APPROVED';
                  const isRejected = req.requestStatus === 'REJECTED';

                  return (
                    <tr key={req.requestId} className={TABLE_CLASSES.tr}>
                      <td className={`${TABLE_CLASSES.td} text-center text-xs font-mono text-gray-500 tabular-nums`}>
                        #{req.requestId}
                      </td>

                      <td className={TABLE_CLASSES.td}>
                        <p className="font-medium text-gray-900">
                          {req.requesterName || `CB${String(req.employeeId || '').padStart(3, '0')}`}
                        </p>
                        <span className="text-xs text-gray-400">
                          {req.createdAt ? formatDateTime(req.createdAt) : '---'}
                        </span>
                      </td>

                      <td className={TABLE_CLASSES.td}>
                        <button
                          type="button"
                          onClick={() => handleOpenRequestDetail(req)}
                          className="font-medium text-gray-900 hover:text-blue-700 hover:underline text-left"
                        >
                          {req.requestTitle || 'Đề nghị bổ sung thông tin'}
                        </button>
                        {req.requestDescription && (
                          <p className="text-xs text-gray-500 mt-0.5 line-clamp-2 max-w-xs">
                            {req.requestDescription}
                          </p>
                        )}
                      </td>

                      <td className={`${TABLE_CLASSES.td} text-xs`}>
                        {changes ? (
                          <div className="space-y-0.5">
                            <span className="font-medium text-gray-700 block">
                              {changes.field}
                            </span>
                            <div className="flex items-center gap-1.5 text-xs">
                              <span className="line-through text-gray-400 truncate max-w-[120px]">
                                {changes.currentValue}
                              </span>
                              <ArrowRight className="h-3 w-3 text-gray-400 shrink-0" />
                              <span className="text-gray-900 font-medium truncate max-w-[140px]">
                                {changes.requestedValue}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">---</span>
                        )}
                      </td>

                      <td className={`${TABLE_CLASSES.td} text-center`}>
                        <span
                          className={`inline-block px-1.5 py-0 rounded-md text-xs font-medium border leading-5 ${
                            isApproved
                              ? 'bg-gray-800 text-white border-gray-800'
                              : isRejected
                              ? 'bg-rose-50 text-rose-700 border-rose-300'
                              : 'bg-amber-50 text-amber-800 border-amber-300'
                          }`}
                        >
                          {isPending ? 'Chờ duyệt' : isApproved ? 'Đã duyệt' : isRejected ? 'Từ chối' : req.requestStatus}
                        </span>
                      </td>

                      <td className={`${TABLE_CLASSES.tdLast} text-center`}>
                        <div className="flex items-center justify-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => handleOpenRequestDetail(req)}
                            className="text-xs text-blue-700 hover:underline px-1"
                          >
                            Xem chi tiết
                          </button>

                          {isPending && (
                            <>
                              {isRequestTccbExclusive(req) ? (
                                <span
                                  title="Thay đổi Lương, Chức vụ, CCCD, Khen thưởng/Kỷ luật hoặc Tuyển dụng thuộc thẩm quyền phê duyệt của Phòng TCCB"
                                  className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800"
                                >
                                  Thẩm quyền TCCB
                                </span>
                              ) : (
                                <button
                                  onClick={() => handleOpenReviewModal(req, 'APPROVED')}
                                  className="inline-flex items-center gap-1 rounded-md bg-blue-700 px-2 py-0.5 text-xs font-medium text-white hover:bg-blue-800 transition"
                                >
                                  <Check className="h-3 w-3" />
                                  <span>Duyệt</span>
                                </button>
                              )}
                              <button
                                onClick={() => handleOpenReviewModal(req, 'REJECTED')}
                                className="inline-flex items-center gap-1 rounded-md border border-rose-300 bg-white px-2 py-0.5 text-xs font-medium text-rose-700 hover:bg-rose-50 transition"
                              >
                                <X className="h-3 w-3" />
                                <span>Từ chối</span>
                              </button>
                            </>
                          )}
                        </div>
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
  )
}
