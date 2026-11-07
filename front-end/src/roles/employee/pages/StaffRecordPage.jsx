import { useToast } from '@/shared/toast/ToastContext'
import { useEffect, useRef, useState } from 'react'
import { FileDown, FileEdit, FileText, Printer, RefreshCw } from 'lucide-react'
import { Link } from 'react-router-dom'
import PageHeader from '@/shared/components/PageHeader'
import { useAuth } from '@/shared/auth/useAuth'
import { fetchPortraitBlob, resolveEmployeeId } from '../api/personalProfileApi'
import { getStaffRecord } from '../api/staffRecordApi'
import StaffRecordDocument from '../components/StaffRecordDocument'
import { exportStaffRecordToWord } from '../utils/exportStaffRecordWord'
import { DocumentSkeleton } from '@/shared/components/Skeleton'

const breadcrumbs = [
  { label: 'Trang chủ', to: '/', icon: 'home' },
  { label: 'Hồ sơ cá nhân', to: '/employee/ho-so-ca-nhan', icon: 'profile' },
  { label: 'Lý lịch viên chức', icon: 'profile', current: true },
]

const printStyle = `
  @media print {
    body,
    .page-canvas {
      background: white !important;
      background-image: none !important;
      color: #000000 !important;
      font-family: 'Times New Roman', Times, serif !important;
    }
    .no-print {
      display: none !important;
    }
    table {
      page-break-inside: auto;
      border-collapse: collapse !important;
    }
    tr {
      page-break-inside: avoid;
      page-break-after: auto;
    }
    thead {
      display: table-header-group;
    }
    @page {
      size: A4 portrait;
      margin: 14mm 15mm 14mm 15mm;
    }
  }
`

export default function StaffRecordPage() {
  const { user, token } = useAuth()
  const toast = useToast()
  const [employeeId, setEmployeeId] = useState(null)
  const [recordData, setRecordData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [notice, setNotice] = useState('')
  const portraitUrlRef = useRef('')

  async function loadData(signal) {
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
        empId = await resolveEmployeeId(user, token, signal)
      }

      if (!empId) {
        setErrorMessage('Không tìm thấy mã hồ sơ cán bộ tương ứng với tài khoản đang đăng nhập.')
        setLoading(false)
        return
      }

      setEmployeeId(empId)
      const data = await getStaffRecord(empId, token, signal)

      // Nếu hồ sơ chưa có ảnh chân dung dạng data URL, thử lấy stream nhị phân từ GET /api/employees/{id}/portrait
      if (!data.profile.portrait && !data.profile.portraitPhoto) {
        try {
          const blobUrl = await fetchPortraitBlob(empId, token, signal)
          if (blobUrl) {
            if (portraitUrlRef.current) URL.revokeObjectURL(portraitUrlRef.current)
            portraitUrlRef.current = blobUrl
            data.profile.portrait = blobUrl
          }
        } catch {
          // Bỏ qua nếu cán bộ chưa có ảnh
        }
      }

      setRecordData(data)
    } catch (err) {
      if (err?.name === 'AbortError') return
      setErrorMessage(err?.message || 'Không thể tải sơ yếu lý lịch viên chức.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    loadData(controller.signal)

    return () => {
      controller.abort()
      if (portraitUrlRef.current) {
        URL.revokeObjectURL(portraitUrlRef.current)
      }
    }
  }, [user, token])

  function printRecord() {
    window.print()
  }

  function handleExportWord() {
    try {
      exportStaffRecordToWord(recordData)
      toast.success('Đã xuất Sơ yếu lý lịch Mẫu 2C ra file Word (.doc) thành công!')
    } catch (err) {
      toast.error(err?.message || 'Không thể xuất file Word.')
    }
  }

  function exportPdf() {
    setNotice('Trong hộp thoại in ấn của trình duyệt, chọn "Lưu dưới dạng PDF" (Save as PDF) tại mục Máy in.')
    window.print()
  }

  return (
    <div className="page-canvas min-h-screen">
      <style>{printStyle}</style>
      <div className="no-print">
        <PageHeader items={breadcrumbs} />
      </div>
      <main className="px-4 py-6 sm:px-6 sm:py-8">
        <div className="mx-auto max-w-5xl">
          <div className="no-print mb-5 flex flex-col gap-4 rounded-xl border border-slate-200 bg-white/95 p-4 shadow-sm backdrop-blur-xs sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div>
              <p className="text-sm font-semibold text-slate-800">Sơ yếu lý lịch viên chức</p>
              <p className="mt-0.5 text-xs text-slate-500">
                Mẫu 2C-BNV/2008 của Bộ Nội vụ · Hỗ trợ xem trực tuyến, in ấn và xuất file PDF
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to="/employee/ho-so-ca-nhan/bo-sung-ly-lich"
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/80 px-3 py-2 text-sm font-semibold text-brand transition hover:bg-blue-100"
              >
                <FileEdit className="h-4 w-4" aria-hidden="true" />
                Bổ sung lý lịch
              </Link>
              <button
                type="button"
                disabled={loading}
                onClick={() => loadData()}
                title="Tải lại dữ liệu"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span className="hidden sm:inline">Làm mới</span>
              </button>
              <button
                type="button"
                disabled={loading || !recordData}
                onClick={handleExportWord}
                title="Tải về file Word (.doc) chuẩn mẫu 2C"
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-sm font-semibold text-brand transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Xuất Word</span>
              </button>
              <button
                type="button"
                disabled={loading || !recordData}
                onClick={exportPdf}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-brand hover:bg-blue-50 hover:text-brand disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FileDown className="h-4 w-4" aria-hidden="true" />
                Xuất PDF
              </button>
              <button
                type="button"
                disabled={loading || !recordData}
                onClick={printRecord}
                className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#1e3a8a] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Printer className="h-4 w-4" aria-hidden="true" />
                In lý lịch
              </button>
            </div>
          </div>

          {/* Thông báo hướng dẫn in/xuất */}
          {notice ? (
            <div
              role="status"
              className="no-print mb-4 flex items-center justify-between rounded-md border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900"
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
              className="no-print mb-4 flex items-center justify-between rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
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

          {loading ? <DocumentSkeleton /> : <StaffRecordDocument data={recordData} />}
        </div>
      </main>
    </div>
  )
}
