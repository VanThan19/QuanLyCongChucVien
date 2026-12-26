import { useEffect, useRef, useState } from 'react'
import { Upload } from 'lucide-react'
import EnterpriseHeader from '@/shared/components/EnterpriseHeader'
import { useToast } from '@/shared/toast/ToastContext'
import { useProfileStatus } from '../hooks/useProfileStatus'
import ProfileLockBanner from '../components/ProfileLockBanner'
import { useAuth } from '@/shared/auth/useAuth'
import { resolveEmployeeId } from '../api/personalProfileApi'
import {
  deleteDigitalFile,
  downloadDigitalFile,
  fetchFileBlob,
  getDigitalFiles,
  uploadDigitalFile,
} from '../api/digitalFileApi'
import DigitalFilePreview from '../components/DigitalFilePreview'
import DigitalFileTable from '../components/DigitalFileTable'
import DigitalFileUpload from '../components/DigitalFileUpload'
import { sortDigitalFiles } from '../data/digitalFiles'

export default function DigitalFilePage() {
  const { user, token } = useAuth()
  const toast = useToast()
  const { isPending, isApproved, isLocked, isEditWindowActive, editWindowUntil, isRejected, rejectReason } =
    useProfileStatus()
  const [employeeId, setEmployeeId] = useState(null)
  const [files, setFiles] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [preview, setPreview] = useState(null)
  const [pendingDeleteId, setPendingDeleteId] = useState('')
  const [notice, setNotice] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const objectUrls = useRef(new Set())

  useEffect(() => {
    let active = true
    const controller = new AbortController()

    async function loadData() {
      if (!token) {
        setLoading(false)
        setErrorMessage('Chưa đăng nhập hoặc phiên làm việc đã hết hạn.')
        return
      }
      setLoading(true)
      setErrorMessage('')
      try {
        let empId = Number(user?.employeeId)
        if (!Number.isInteger(empId) || empId <= 0) {
          empId = await resolveEmployeeId(user, token, controller.signal)
        }

        if (!active) return

        if (!empId) {
          setErrorMessage('Không tìm thấy mã hồ sơ cán bộ tương ứng với tài khoản đang đăng nhập.')
          setLoading(false)
          return
        }

        setEmployeeId(empId)
        const data = await getDigitalFiles(empId, token, controller.signal)
        if (active) {
          setFiles(data)
        }
      } catch (err) {
        if (!active || err?.name === 'AbortError') return
        setErrorMessage(err?.message || 'Không thể tải danh sách hồ sơ số hóa.')
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadData()

    return () => {
      active = false
      controller.abort()
    }
  }, [user, token])

  useEffect(() => {
    const urls = objectUrls.current
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [])

  const rows = sortDigitalFiles(files)

  async function handleAddFile({ category, file }) {
    if (!employeeId) {
      setErrorMessage('Chưa xác định được mã cán bộ để tải lên hồ sơ.')
      return
    }

    setSubmitting(true)
    setNotice('')
    setErrorMessage('')

    try {
      const created = await uploadDigitalFile(employeeId, { category, file }, token)
      setFiles((current) => [created, ...current])
      setUploading(false)
      toast.success('Đã tải lên hồ sơ số hóa thành công!')
      setNotice('Đã tải lên hồ sơ số hóa thành công.')
    } catch (err) {
      setErrorMessage(err?.message || 'Có lỗi xảy ra khi tải lên hồ sơ số hóa.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDownload(file) {
    setNotice('')
    setErrorMessage('')
    try {
      await downloadDigitalFile(file.id, file.name, token)
    } catch (err) {
      setErrorMessage(err?.message || 'Có lỗi xảy ra khi tải tệp xuống.')
    }
  }

  async function handleView(file) {
    setNotice('')
    setErrorMessage('')
    try {
      const objectUrl = await fetchFileBlob(file.id, token)
      objectUrls.current.add(objectUrl)
      setPreview({
        ...file,
        objectUrl,
      })
    } catch (err) {
      setErrorMessage(err?.message || 'Có lỗi xảy ra khi tải nội dung tệp xem trước.')
    }
  }

  async function handleConfirmDelete(id) {
    setNotice('')
    setErrorMessage('')
    try {
      await deleteDigitalFile(id, token)
      const target = files.find((file) => file.id === id)
      if (target?.objectUrl) {
        URL.revokeObjectURL(target.objectUrl)
        objectUrls.current.delete(target.objectUrl)
      }
      setFiles((current) => current.filter((file) => file.id !== id))
      if (preview?.id === id) setPreview(null)
      toast.success('Đã xóa hồ sơ số hóa thành công!')
      setNotice('Đã xóa hồ sơ số hóa thành công.')
    } catch (err) {
      setErrorMessage(err?.message || 'Có lỗi xảy ra khi xóa hồ sơ số hóa.')
    } finally {
      setPendingDeleteId('')
    }
  }

  return (
    <div className="min-h-screen bg-[#F1F5F9] pb-12 font-sans text-gray-800 antialiased">
      <EnterpriseHeader
        title="Hồ sơ số hóa"
        subtitle="Bằng cấp, quyết định và giấy tờ minh chứng đính kèm"
        actions={
          !isLocked && (
            <button
              type="button"
              disabled={loading || !employeeId}
              onClick={() => {
                setNotice('')
                setErrorMessage('')
                setPendingDeleteId('')
                setUploading(true)
              }}
              className="inline-flex items-center gap-1 rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Tải lên
            </button>
          )
        }
      />

      <main className="mx-auto max-w-7xl px-4 sm:px-6 pt-2.5 space-y-2.5">
        <ProfileLockBanner
          isPending={isPending}
          isApproved={isApproved}
          isEditWindowActive={isEditWindowActive}
          editWindowUntil={editWindowUntil}
          isRejected={isRejected}
          rejectReason={rejectReason}
        />

        {notice ? (
          <div
            role="status"
            className="flex items-center justify-between border border-gray-300 border-l-4 border-l-blue-700 bg-white px-3.5 py-2 text-xs text-gray-800"
          >
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice('')} className="text-xs font-medium text-blue-700 hover:underline">
              Đóng
            </button>
          </div>
        ) : null}

        {errorMessage ? (
          <div
            role="alert"
            className="flex items-center justify-between border border-rose-300 border-l-4 border-l-rose-700 bg-rose-50 px-3.5 py-2 text-xs text-rose-800"
          >
            <span>{errorMessage}</span>
            <button type="button" onClick={() => setErrorMessage('')} className="text-xs font-medium hover:underline">
              Đóng
            </button>
          </div>
        ) : null}

        <section className="overflow-hidden border border-gray-200 bg-white">
          <DigitalFileTable
            files={rows}
            readOnly={isLocked}
            loading={loading}
            pendingDeleteId={pendingDeleteId}
            onView={handleView}
            onDownload={handleDownload}
            onAskDelete={setPendingDeleteId}
            onConfirmDelete={handleConfirmDelete}
            onCancelDelete={() => setPendingDeleteId('')}
          />
        </section>
      </main>

      {uploading ? (
        <DigitalFileUpload
          submitting={submitting}
          onClose={() => {
            if (!submitting) setUploading(false)
          }}
          onSubmit={handleAddFile}
        />
      ) : null}

      {preview ? (
        <DigitalFilePreview
          file={preview}
          onClose={() => setPreview(null)}
          onDownload={handleDownload}
        />
      ) : null}
    </div>
  )
}
