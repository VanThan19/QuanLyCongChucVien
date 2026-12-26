import { Loader2 } from 'lucide-react'
import { fileExtension, formatUploadDate } from '@/shared/data/digitalFiles'
import { TABLE_CLASSES } from '@/shared/components/DataTable'

export default function DigitalFileTable({
  readOnly = false,
  files = [],
  loading = false,
  pendingDeleteId,
  onView,
  onDownload,
  onAskDelete,
  onConfirmDelete,
  onCancelDelete,
}) {
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-gray-500">
        <Loader2 className="h-6 w-6 animate-spin text-blue-700" />
        <p className="mt-2.5 text-[13px]">Đang tải danh sách hồ sơ số hóa...</p>
      </div>
    )
  }

  if (files.length === 0) {
    return <p className="px-4 py-8 text-center text-[13px] text-gray-500">Chưa có hồ sơ số hóa.</p>
  }

  return (
    <div className="overflow-x-auto">
      <table className={`${TABLE_CLASSES.table} min-w-[920px]`}>
        <thead>
          <tr className={TABLE_CLASSES.theadRow}>
            <th className={TABLE_CLASSES.th}>Tên file</th>
            <th className={`${TABLE_CLASSES.th} w-36 whitespace-nowrap`}>Loại file</th>
            <th className={`${TABLE_CLASSES.th} w-36 whitespace-nowrap`}>Ngày tải lên</th>
            <th className={`${TABLE_CLASSES.th} w-48 whitespace-nowrap`}>Người tải lên</th>
            <th className={`${TABLE_CLASSES.thLast} w-56 text-right`}>Thao tác</th>
          </tr>
        </thead>
        <tbody className={TABLE_CLASSES.tbody}>
          {files.map((file) => {
            const confirming = pendingDeleteId === file.id
            const extension = fileExtension(file.name)
            return (
              <tr key={file.id} className={TABLE_CLASSES.tr}>
                <td className={`${TABLE_CLASSES.td} font-medium text-gray-900`}>
                  <span>{file.name}</span>
                  {extension ? (
                    <span className="ml-2 rounded-md border border-gray-200 bg-gray-100 px-1.5 py-0.5 text-xs font-medium text-gray-600">
                      {extension}
                    </span>
                  ) : null}
                </td>
                <td className={`${TABLE_CLASSES.td} whitespace-nowrap text-gray-700`}>{file.category}</td>
                <td className={`${TABLE_CLASSES.td} whitespace-nowrap text-gray-700`}>
                  {formatUploadDate(file.uploadedAt)}
                </td>
                <td className={`${TABLE_CLASSES.td} text-gray-700`}>{file.uploader}</td>
                <td className={`${TABLE_CLASSES.tdLast} text-right`}>
                  {confirming ? (
                    <div className="flex items-center justify-end gap-2 text-xs">
                      <span className="text-gray-500">Xóa?</span>
                      <button
                        type="button"
                        onClick={onCancelDelete}
                        className="font-medium text-gray-600 hover:text-gray-900"
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        onClick={() => onConfirmDelete(file.id)}
                        className="font-medium text-red-600 hover:underline"
                      >
                        Xác nhận
                      </button>
                    </div>
                  ) : (
                    <div className="flex justify-end gap-3 text-[13px]">
                      <button
                        type="button"
                        onClick={() => onView(file)}
                        className="font-medium text-blue-700 hover:underline"
                      >
                        Xem
                      </button>
                      <button
                        type="button"
                        onClick={() => onDownload(file)}
                        className="font-medium text-blue-700 hover:underline"
                      >
                        Tải xuống
                      </button>
                      {!readOnly && (
                        <button
                          type="button"
                          onClick={() => onAskDelete(file.id)}
                          className="font-medium text-red-600 hover:underline"
                        >
                          Xóa
                        </button>
                      )}
                    </div>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
