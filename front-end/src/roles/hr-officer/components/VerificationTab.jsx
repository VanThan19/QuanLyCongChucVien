import LoadError from '@/shared/components/LoadError'
import { TABLE_CLASSES } from '@/shared/components/DataTable'
import { formatDay } from '@/shared/utils/date'

export default function VerificationTab({
  setRequestStatusFilter,
  requestStatusFilter,
  requests,
  loadingRequests,
  requestsError,
  handleOpenReview,
}) {
  return (
    <div className="space-y-2.5">
      <div className="border border-gray-200 bg-white px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs font-semibold text-gray-700 mr-1">Trạng thái:</span>
          {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((st) => (
            <button
              key={st}
              onClick={() => setRequestStatusFilter(st)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition ${
                requestStatusFilter === st
                  ? 'bg-blue-700 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-200'
              }`}
            >
              {st === 'ALL' ? 'Tất cả' : st === 'PENDING' ? 'Chờ thẩm tra' : st === 'APPROVED' ? 'Đã duyệt' : 'Từ chối'}
            </button>
          ))}
        </div>

        <div className="text-xs text-gray-500 tabular-nums">
          Tổng: <strong className="text-gray-900">{requests.length}</strong> yêu cầu
        </div>
      </div>

      <div className={TABLE_CLASSES.wrapper}>
        {loadingRequests ? (
          <div className="py-12 text-center text-gray-500 text-xs">
            Đang nạp danh sách yêu cầu thẩm định...
          </div>
        ) : requestsError ? (
          <LoadError what="yêu cầu bổ sung lý lịch" message={requestsError} />
        ) : requests.length === 0 ? (
          <div className="py-12 text-center text-gray-400 text-xs">
            Hiện không có yêu cầu bổ sung lý lịch nào cần thẩm tra.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className={TABLE_CLASSES.table}>
              <thead>
                <tr className={TABLE_CLASSES.theadRow}>
                  <th className="px-2.5 py-2 w-11 text-center border-r border-gray-200">STT</th>
                  <th className={TABLE_CLASSES.th}>Cán bộ đề nghị</th>
                  <th className={TABLE_CLASSES.th}>Đơn vị trực thuộc</th>
                  <th className={TABLE_CLASSES.th}>Mục bổ sung / thay đổi</th>
                  <th className={`${TABLE_CLASSES.th} text-center`}>Ngày gửi</th>
                  <th className={`${TABLE_CLASSES.th} text-center`}>Trạng thái</th>
                  <th className={`${TABLE_CLASSES.thLast} text-center`}>Thao tác</th>
                </tr>
              </thead>
              <tbody className={TABLE_CLASSES.tbody}>
                {requests.map((req, idx) => (
                  <tr key={req.requestId || idx} className={TABLE_CLASSES.tr}>
                    <td className="px-2.5 py-2 text-center text-xs text-gray-400 font-mono tabular-nums border-r border-gray-200">
                      {idx + 1}
                    </td>
                    <td className={`${TABLE_CLASSES.td} font-medium text-gray-900`}>
                      {req.requesterName || 'Cán bộ'}
                    </td>
                    <td className={`${TABLE_CLASSES.td} text-xs text-gray-700`}>
                      {req.unitName || 'Đơn vị'}
                    </td>
                    <td className={`${TABLE_CLASSES.td} text-xs text-gray-600 max-w-[260px] truncate`}>
                      {req.requestedContent || req.note || 'Cập nhật bằng cấp, văn bằng chứng chỉ mới'}
                    </td>
                    <td className={`${TABLE_CLASSES.td} text-xs text-gray-500 text-center tabular-nums`}>
                      {req.createdAt ? formatDay(req.createdAt) : 'Mới gửi'}
                    </td>
                    <td className={`${TABLE_CLASSES.td} text-center`}>
                      {req.requestStatus === 'PENDING' ? (
                        <span className="inline-block px-1.5 py-0 rounded-md text-xs font-medium bg-amber-50 text-amber-800 border border-amber-300 leading-5">
                          Chờ thẩm tra
                        </span>
                      ) : req.requestStatus === 'APPROVED' ? (
                        <span className="inline-block px-1.5 py-0 rounded-md text-xs font-medium bg-gray-800 text-white border border-gray-800 leading-5">
                          Đã duyệt
                        </span>
                      ) : (
                        <span className="inline-block px-1.5 py-0 rounded-md text-xs font-medium bg-rose-50 text-rose-700 border border-rose-300 leading-5">
                          Từ chối
                        </span>
                      )}
                    </td>
                    <td className={`${TABLE_CLASSES.tdLast} text-center`}>
                      {req.requestStatus === 'PENDING' ? (
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => handleOpenReview(req, 'APPROVED')}
                            className="px-2.5 py-1 rounded-md bg-blue-700 text-white text-xs font-medium hover:bg-blue-800 transition"
                          >
                            Duyệt
                          </button>
                          <button
                            onClick={() => handleOpenReview(req, 'REJECTED')}
                            className="px-2.5 py-1 rounded-md border border-rose-300 text-rose-700 text-xs font-medium hover:bg-rose-50 transition"
                          >
                            Từ chối
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400 italic">Đã xử lý</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
