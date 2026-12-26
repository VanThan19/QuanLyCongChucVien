import { useState, useEffect } from 'react'
import {
  History, Search, RefreshCw
} from 'lucide-react'
import { fetchAllAuditLogs } from '@/shared/api/auditLogApi'
import { TABLE_CLASSES } from '@/shared/components/DataTable'
import LoadError from '@/shared/components/LoadError'
import { auditActionLabel, auditEntityLabel } from '@/shared/data/auditLabels'

export default function AuditTrailTab({ token }) {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [totalElements, setTotalElements] = useState(0)
  const [searchTerm, setSearchTerm] = useState('')

  const loadData = async (targetPage = 0) => {
    try {
      setLoading(true)
      const res = await fetchAllAuditLogs(targetPage, 20, token)
      setLogs(res.content || [])
      setTotalPages(res.totalPages || 1)
      setTotalElements(res.totalElements || 0)
      setPage(targetPage)
      setLoadError('')
    } catch (err) {
      console.error('Lỗi nạp nhật ký audit trail:', err)
      setLogs([])
      setLoadError(err?.message || 'Lỗi máy chủ')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(0)
  }, [token])

  const filteredLogs = logs.filter((log) => {
    if (!searchTerm) return true
    const term = searchTerm.toLowerCase()
    return (
      auditActionLabel(log.actionName).toLowerCase().includes(term) ||
      (log.userFullName && log.userFullName.toLowerCase().includes(term)) ||
      auditEntityLabel(log.entityName).toLowerCase().includes(term) ||
      (log.entityId && log.entityId.toLowerCase().includes(term)) ||
      (log.oldData && log.oldData.toLowerCase().includes(term)) ||
      (log.newData && log.newData.toLowerCase().includes(term))
    )
  })

  return (
    <div className="space-y-2.5">
      {/* Header Info Banner */}
      <div className="border border-gray-200 bg-white px-3.5 py-2.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <History className="w-4 h-4 text-gray-500 shrink-0" />
          <div>
            <h3 className="text-[13px] font-semibold text-gray-900">
              Nhật Ký Lưu Vết Hồ Sơ Pháp Lý (Audit Trail)
            </h3>
            <p className="text-xs text-gray-500">
              Lưu vết đầy đủ thời điểm, người phê duyệt, dữ liệu trước và sau chỉnh sửa.
            </p>
          </div>
        </div>

        <button
          onClick={() => loadData(0)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-gray-300 bg-white text-xs font-medium text-gray-700 hover:bg-gray-50 transition shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Làm mới ({totalElements})</span>
        </button>
      </div>

      {/* Toolbar */}
      <div className="border border-gray-200 bg-white px-3 py-2 flex items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
          <input
            type="text"
            placeholder="Tìm theo người thực hiện, thao tác, đối tượng..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8 pr-3 py-1 text-xs rounded-md border border-gray-300 focus:outline-none focus:border-blue-700"
          />
        </div>

        <div className="text-xs text-gray-500 tabular-nums">
          Trang <strong>{page + 1}</strong> / {totalPages} (Tổng <strong>{totalElements}</strong> lượt)
        </div>
      </div>

      {/* Bảng Audit Log */}
      <div className={TABLE_CLASSES.wrapper}>
        {loading ? (
          <div className="py-12 text-center text-gray-500 text-xs">
            Đang nạp nhật ký kiểm toán hệ thống...
          </div>
        ) : loadError ? (
          <LoadError what="nhật ký" message={loadError} />
        ) : filteredLogs.length === 0 ? (
          <div className="py-12 text-center text-gray-400 text-xs">
            Chưa có ghi nhận thay đổi nào trên hệ thống.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className={TABLE_CLASSES.table}>
              <thead>
                <tr className={TABLE_CLASSES.theadRow}>
                  <th className={TABLE_CLASSES.th}>Thời Gian</th>
                  <th className={TABLE_CLASSES.th}>Người Thực Hiện / Duyệt</th>
                  <th className={TABLE_CLASSES.th}>Hành Động</th>
                  <th className={TABLE_CLASSES.th}>Thực Thể / Đối Tượng</th>
                  <th className={TABLE_CLASSES.th}>Dữ Liệu Cũ (Trước Sửa)</th>
                  <th className={TABLE_CLASSES.thLast}>Dữ Liệu Mới (Sau Duyệt)</th>
                </tr>
              </thead>
              <tbody className={TABLE_CLASSES.tbody}>
                {filteredLogs.map((log) => (
                  <tr key={log.auditLogId} className={TABLE_CLASSES.tr}>
                    <td className={`${TABLE_CLASSES.td} whitespace-nowrap font-mono text-gray-500 text-[11px] tabular-nums`}>
                      {log.createdAt ? log.createdAt.replace('T', ' ').slice(0, 19) : ''}
                    </td>
                    <td className={TABLE_CLASSES.td}>
                      <div className="font-medium text-gray-900">{log.userFullName}</div>
                      <div className="text-[11px] text-gray-400">@{log.userName || 'system'}</div>
                    </td>
                    <td className={TABLE_CLASSES.td}>
                      <span className="inline-block px-1.5 py-0 rounded-sm font-medium text-[11px] whitespace-nowrap bg-gray-100 text-gray-800 border border-gray-300 leading-5">
                        {auditActionLabel(log.actionName)}
                      </span>
                    </td>
                    <td className={`${TABLE_CLASSES.td} text-xs`}>
                      <span className="font-medium text-gray-800">{auditEntityLabel(log.entityName)}</span>
                      <span className="text-gray-400 text-[11px] ml-1">#{log.entityId}</span>
                    </td>
                    <td className={`${TABLE_CLASSES.td} max-w-xs`}>
                      {log.oldData ? (
                        <div className="rounded-sm bg-rose-50 px-2 py-0.5 text-rose-800 border border-rose-200 text-[11px] whitespace-normal break-words" title={log.oldData}>
                          {log.oldData}
                        </div>
                      ) : (
                        <span className="text-gray-400 italic text-xs">Trống</span>
                      )}
                    </td>
                    <td className={`${TABLE_CLASSES.tdLast} max-w-xs`}>
                      {log.newData ? (
                        <div className="rounded-sm bg-gray-100 px-2 py-0.5 text-gray-800 border border-gray-300 text-[11px] whitespace-normal break-words" title={log.newData}>
                          {log.newData}
                        </div>
                      ) : (
                        <span className="text-gray-400 italic text-xs">Trống</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs pt-1 text-gray-600 tabular-nums">
          <button
            disabled={page === 0}
            onClick={() => loadData(page - 1)}
            className="px-2.5 py-1 rounded-md border border-gray-300 bg-white font-medium disabled:opacity-40 hover:bg-gray-50"
          >
            ← Trang trước
          </button>
          <span>Trang {page + 1} / {totalPages}</span>
          <button
            disabled={page >= totalPages - 1}
            onClick={() => loadData(page + 1)}
            className="px-2.5 py-1 rounded-md border border-gray-300 bg-white font-medium disabled:opacity-40 hover:bg-gray-50"
          >
            Trang tiếp →
          </button>
        </div>
      )}
    </div>
  )
}
