import { useEffect, useRef, useState } from 'react'
import { Upload } from 'lucide-react'
import PageHeader from '@/shared/components/PageHeader'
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

const breadcrumbs = [
  { label: 'Trang chủ', to: '/', icon: 'home' },
  { label: 'Hồ sơ cá nhân', to: '/employee/ho-so-ca-nhan', icon: 'profile' },
  { label: 'Hồ sơ số hóa', icon: 'profile', current: true },
]

export default function DigitalFilePage() {
  const { user, token } = useAuth()
  const toast = useToast()
  const { isPending, isApproved, isLocked } = useProfileStatus()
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
    <div className="page-canvas min-h-screen">
      <PageHeader items={breadcrumbs} />
      <main className="px-4 py-5 sm:px-6">
        <div className="mx-auto max-w-6xl">
          {/* Lock Banner */}
          <ProfileLockBanner isPending={isPending} isApproved={isApproved} />

          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-semibold text-slate-900">Hồ sơ số hóa</h1>
              <p className="mt-1 text-sm text-slate-500">Bằng cấp, quyết định và giấy tờ đính kèm</p>
            </div>
            {!isLocked && (
            <button
              type="button"
              disabled={loading || !employeeId}
              onClick={() => {
                setNotice('')
                setErrorMessage('')
                setPendingDeleteId('')
                setUploading(true)
              }}
              className="inline-flex items-center gap-1.5 rounded-md bg-brand px-3.5 py-2 text-sm font-medium text-white transition hover:bg-[#1e3a8a] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              Tải lên
            </button>
          )}
          </div>

          {/* Thông báo thành công */}
          {notice ? (
            <div
              role="status"
              className="mb-4 flex items-center justify-between rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
            >
              <span>{notice}</span>
              <button
                type="button"
                onClick={() => setNotice('')}
                className="text-xs font-semibold hover:underline"
              >
                Đóng
              </button>
            </div>
          ) : null}

          {/* Thông báo lỗi */}
          {errorMessage ? (
            <div
              role="alert"
              className="mb-4 flex items-center justify-between rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              <span>{errorMessage}</span>
              <button
                type="button"
                onClick={() => setErrorMessage('')}
                className="text-xs font-semibold hover:underline"
              >
                Đóng
              </button>
            </div>
          ) : null}

          <section className="overflow-hidden rounded-md border border-[#e6e8ee] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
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
        </div>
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
