import {
  Filter,
  RefreshCw,
  Check,
  X,
} from 'lucide-react'
import LoadError from '@/shared/components/LoadError'
import { formatDay } from '@/shared/utils/date'

export default function RequestsTab({
  setRequestStatusFilter,
  requestStatusFilter,
  loadRequests,
  loadingRequests,
  requestsError,
  requests,
  handleOpenReview,
}) {
  return (
    <div className="space-y-3">
      <div className="border border-gray-200 bg-white px-3 py-2.5 flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="w-3.5 h-3.5 text-gray-400" />
          <span className="text-xs font-semibold text-gray-700">Trạng thái:</span>
          <div className="flex gap-1">
            {[
              { key: 'ALL', label: 'Tất cả' },
              { key: 'PENDING', label: 'Chờ duyệt' },
              { key: 'APPROVED', label: 'Đã duyệt' },
              { key: 'REJECTED', label: 'Đã từ chối' },
            ].map((st) => (
              <button
                key={st.key}
                onClick={() => setRequestStatusFilter(st.key)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
                  requestStatusFilter === st.key
                    ? 'bg-blue-700 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-200'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={loadRequests}
          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-gray-700 hover:text-blue-700 rounded-md border border-gray-300 bg-white hover:bg-gray-50 transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Làm mới</span>
        </button>
      </div>

      <div className="bg-white border border-gray-200 overflow-hidden">
        {loadingRequests ? (
          <div className="py-12 text-center text-gray-400 flex flex-col items-center justify-center gap-2">
            <RefreshCw className="w-5 h-5 animate-spin text-blue-700" />
            <p className="text-xs">Đang tải danh sách yêu cầu lý lịch...</p>
          </div>
        ) : requestsError ? (
          <LoadError what="yêu cầu bổ sung lý lịch" message={requestsError} />
        ) : requests.length === 0 ? (
          <div className="py-12 text-center text-xs text-gray-400">
            Không có yêu cầu bổ sung lý lịch nào.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-gray-100 text-gray-700 text-xs font-medium uppercase tracking-wide border-b border-gray-300">
                  <th className="px-3 py-2 border-r border-gray-200">Cán bộ gửi</th>
                  <th className="px-3 py-2 border-r border-gray-200">Đơn vị</th>
                  <th className="px-3 py-2 bg-gray-200/70 border-r border-gray-200">Phần mục thay đổi</th>
                  <th className="px-3 py-2 border-r border-gray-200">Lý do / căn cứ</th>
                  <th className="px-3 py-2 text-center border-r border-gray-200">Ngày gửi</th>
                  <th className="px-3 py-2 text-center border-r border-gray-200">Trạng thái</th>
                  <th className="px-3 py-2 text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {requests.map((r) => {
                  const reqStatus = r.requestStatus || r.status
                  return (
                    <tr key={r.requestId} className="hover:bg-gray-50 transition-colors">
                      <td className="px-3 py-2 border-r border-gray-200">
                        <div className="font-medium text-gray-900">{r.requesterName || r.employeeName || `CB #${r.employeeId}`}</div>
                        <div className="text-xs text-gray-500 font-mono">
                          {r.employeeCode || `ID: ${r.employeeId}`}
                        </div>
                      </td>
                      <td className="px-3 py-2 text-xs text-gray-700 border-r border-gray-200">
                        {r.unitName || '—'}
                      </td>
                      <td className="px-3 py-2 text-xs bg-gray-50/90 border-r border-gray-200">
                        <span className="font-medium text-gray-900">
                          {r.requestTitle || r.sectionName || 'Cập nhật lý lịch'}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-xs text-gray-600 max-w-xs truncate border-r border-gray-200" title={r.requestDescription || r.requestReason || ''}>
                        {r.requestDescription || r.requestReason || 'Bổ sung thông tin hồ sơ'}
                      </td>
                      <td className="px-3 py-2 text-xs text-gray-500 text-center tabular-nums border-r border-gray-200">
                        {r.createdAt ? formatDay(r.createdAt) : '—'}
                      </td>
                      <td className="px-3 py-2 text-center border-r border-gray-200">
                        <span
                          className={`inline-block px-1.5 py-0 rounded-md text-xs font-medium border leading-5 ${
                            reqStatus === 'APPROVED'
                              ? 'bg-gray-800 text-white border-gray-800'
                              : reqStatus === 'REJECTED'
                              ? 'bg-rose-50 text-rose-700 border-rose-300'
                              : 'bg-amber-50 text-amber-800 border-amber-300'
                          }`}
                        >
                          {reqStatus === 'APPROVED'
                            ? 'Đã duyệt'
                            : reqStatus === 'REJECTED'
                            ? 'Từ chối'
                            : 'Chờ duyệt'}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-center">
                        {reqStatus === 'PENDING' ? (
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => handleOpenReview(r, 'APPROVED')}
                              className="px-2.5 py-1 bg-blue-700 hover:bg-blue-800 text-white rounded-md text-xs font-medium transition inline-flex items-center gap-1"
                            >
                              <Check className="w-3 h-3" />
                              Duyệt
                            </button>
                            <button
                              onClick={() => handleOpenReview(r, 'REJECTED')}
                              className="px-2.5 py-1 bg-white hover:bg-rose-50 text-rose-700 rounded-md text-xs font-medium transition border border-rose-300 inline-flex items-center gap-1"
                            >
                              <X className="w-3 h-3" />
                              Từ chối
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400 italic">Đã xử lý</span>
                        )}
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
