import { useEffect, useRef, useState } from 'react'
import { Download, Eye, X } from 'lucide-react'
import { useAuth } from '@/shared/auth/useAuth'
import { downloadDigitalFile, fetchFileBlob, getDigitalFiles } from '@/roles/employee/api/digitalFileApi'
import DigitalFilePreview from '@/roles/employee/components/DigitalFilePreview'
import { formatUploadDate, sortDigitalFiles } from '@/roles/employee/data/digitalFiles'

/** Phòng TCCB xem và tải tệp số hóa của một cán bộ để thẩm tra. Chỉ xem, không sửa. */
export default function StaffFilesModal({ staff, onClose }) {
  const { token } = useAuth()
  const [files, setFiles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [preview, setPreview] = useState(null)
  const objectUrls = useRef(new Set())

  useEffect(() => {
    const controller = new AbortController()
    getDigitalFiles(staff.employeeId, token, controller.signal)
      .then((list) => setFiles(sortDigitalFiles(list)))
      .catch((err) => {
        if (err?.name !== 'AbortError') setError(err?.message || 'Không tải được danh sách tệp.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [staff.employeeId, token])

  useEffect(() => {
    const urls = objectUrls.current
    return () => urls.forEach((url) => URL.revokeObjectURL(url))
  }, [])

  async function handleView(file) {
    setError('')
    try {
      const objectUrl = await fetchFileBlob(file.id, token)
      objectUrls.current.add(objectUrl)
      setPreview({ ...file, objectUrl })
    } catch (err) {
      setError(err?.message || 'Không xem được tệp.')
    }
  }

  async function handleDownload(file) {
    setError('')
    try {
      await downloadDigitalFile(file.id, file.name, token)
    } catch (err) {
      setError(err?.message || 'Không tải được tệp.')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-label={`Hồ sơ số hóa của ${staff.birthName}`}
        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-md bg-white shadow-xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-gray-200 px-4 py-3">
          <h2 className="text-sm font-semibold text-gray-900">
            Hồ sơ số hóa: {staff.birthName} <span className="font-normal text-gray-500">({staff.employeeCode})</span>
          </h2>
          <button type="button" onClick={onClose} aria-label="Đóng" className="rounded-md p-1 text-gray-500 hover:bg-gray-100">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-4 py-3 text-xs">
          {error && <p className="mb-2 rounded-md border border-rose-300 bg-rose-50 p-2 text-rose-800">{error}</p>}
          {loading ? (
            <p className="py-6 text-center text-gray-500">Đang tải...</p>
          ) : files.length === 0 ? (
            !error && <p className="py-6 text-center text-gray-500">Cán bộ này chưa có tệp số hóa.</p>
          ) : (
            <ul className="divide-y divide-gray-200">
              {files.map((file) => (
                <li key={file.id} className="flex items-center justify-between gap-3 py-2">
                  <div className="min-w-0">
                    <div className="truncate font-medium text-gray-900">{file.name}</div>
                    <div className="text-gray-500">
                      {file.category} • {formatUploadDate(file.uploadedAt)} • {file.uploader}
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button type="button" onClick={() => handleView(file)} className="inline-flex items-center gap-1 rounded-md border border-gray-300 px-2 py-1 hover:bg-gray-50">
                      <Eye className="h-3 w-3" /> Xem
                    </button>
                    <button type="button" onClick={() => handleDownload(file)} className="inline-flex items-center gap-1 rounded-md border border-gray-300 px-2 py-1 hover:bg-gray-50">
                      <Download className="h-3 w-3" /> Tải
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
      {preview && <DigitalFilePreview file={preview} onClose={() => setPreview(null)} onDownload={handleDownload} />}
    </div>
  )
}
