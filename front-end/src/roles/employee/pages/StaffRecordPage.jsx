import { useToast } from '@/shared/toast/ToastContext'
import { useEffect, useRef, useState } from 'react'
import { FileDown, FileEdit, FileText, Printer, RefreshCw, FilePlus } from 'lucide-react'
import { Link } from 'react-router-dom'
import EnterpriseHeader from '@/shared/components/EnterpriseHeader'
import { useAuth } from '@/shared/auth/useAuth'
import { fetchPortraitBlob, resolveEmployeeId } from '../api/personalProfileApi'
import { getStaffRecord } from '../api/staffRecordApi'
import StaffRecordDocument from '../components/StaffRecordDocument'
import { exportStaffRecordToWord } from '../utils/exportStaffRecordWord'
import { DocumentSkeleton } from '@/shared/components/Skeleton'

const quickSections = [
  { id: 'sec-personal', label: '01. Bản thân & Tuyển dụng' },
  { id: 'sec-education', label: '02. Đào tạo bồi dưỡng' },
  { id: 'sec-work', label: '03. Quá trình công tác' },
  { id: 'sec-history', label: '04. Lịch sử bản thân' },
  { id: 'sec-family', label: '05. Quan hệ gia đình' },
  { id: 'sec-salary', label: '06. Diễn biến lương' },
  { id: 'sec-position', label: '07. Diễn biến chức vụ' },
  { id: 'sec-assessment', label: '08. Nhận xét của cơ quan' },
  { id: 'sec-signatures', label: 'Xác nhận & Ký tên' },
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
  const [recordData, setRecordData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [notice, setNotice] = useState('')
  const [activeSectionId, setActiveSectionId] = useState('sec-personal')
  const portraitUrlRef = useRef('')

  function scrollToSection(id) {
    setActiveSectionId(id)
    const el = document.getElementById(id)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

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
      setErrorMessage(err?.message || 'Không thể tải sơ yếu lý lịch.')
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

  async function handleExportWord() {
    try {
      await exportStaffRecordToWord(recordData)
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
    <div className="page-canvas min-h-screen bg-[#F1F5F9]">
      <style>{printStyle}</style>
      <div className="no-print">
        <EnterpriseHeader
          title="Sơ yếu lý lịch (Mẫu 2C-BNV)"
          subtitle={
            <span className="inline-flex items-center gap-2 flex-wrap">
              <span>{recordData?.profile?.birthName || user?.fullName || 'Hồ sơ cá nhân'}</span>
              <span>•</span>
              <span
                className={`inline-block rounded-sm px-1.5 py-0 text-[10.5px] font-medium border leading-4 ${
                  recordData?.profile?.profileStatus === 'APPROVED'
                    ? 'bg-gray-800 text-white border-gray-800'
                    : recordData?.profile?.profileStatus === 'PENDING'
                    ? 'bg-amber-50 text-amber-800 border-amber-300'
                    : recordData?.profile?.profileStatus === 'REJECTED'
                    ? 'bg-rose-50 text-rose-700 border-rose-300'
                    : 'bg-gray-100 text-gray-700 border-gray-300'
                }`}
              >
                {recordData?.profile?.profileStatus === 'APPROVED'
                  ? 'Đã phê duyệt'
                  : recordData?.profile?.profileStatus === 'PENDING'
                  ? 'Đang chờ xác nhận'
                  : recordData?.profile?.profileStatus === 'REJECTED'
                  ? 'Cần bổ sung'
                  : 'Bản nháp'}
              </span>
            </span>
          }
          actions={
            <>
              {(recordData?.profile?.isEditWindowActive ||
                recordData?.profile?.profileStatus === 'DRAFT' ||
                recordData?.profile?.profileStatus === 'REJECTED') && (
                <Link
                  to="/employee/ho-so-ca-nhan/thong-tin?edit=true"
                  className="inline-flex items-center gap-1 rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-blue-800"
                >
                  <FileEdit className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{recordData?.profile?.isEditWindowActive ? 'Chỉnh sửa (Đang mở)' : 'Chỉnh sửa'}</span>
                </Link>
              )}

              <Link
                to="/employee/ho-so-ca-nhan/bo-sung-ly-lich"
                className="inline-flex items-center gap-1 rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50"
              >
                <FilePlus className="h-3.5 w-3.5 text-gray-600" aria-hidden="true" />
                <span>Bổ sung lý lịch</span>
              </Link>

              <div className="inline-flex divide-x divide-gray-300 overflow-hidden rounded-md border border-gray-300 bg-white">
                <button
                  type="button"
                  disabled={loading || !recordData}
                  onClick={handleExportWord}
                  title="Tải về file Word (.doc) chuẩn Mẫu 2C"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <FileText className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                  <span>Word</span>
                </button>
                <button
                  type="button"
                  disabled={loading || !recordData}
                  onClick={exportPdf}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                >
                  <FileDown className="h-3.5 w-3.5 text-gray-600" aria-hidden="true" />
                  <span>PDF</span>
                </button>
                <button
                  type="button"
                  disabled={loading || !recordData}
                  onClick={printRecord}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                >
                  <Printer className="h-3.5 w-3.5 text-gray-600" aria-hidden="true" />
                  <span>In</span>
                </button>
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={() => loadData()}
                title="Làm mới"
                className="inline-flex items-center gap-1 rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              </button>
            </>
          }
        />
      </div>

      <main className="px-4 py-2 sm:px-6">
        <div>
          {/* Thanh mục lục điều hướng nhanh dạng tab gạch chân */}
          <div className="no-print sticky top-14 z-20 mb-2 border-b border-gray-200 bg-white">
            <div className="flex items-center gap-4 overflow-x-auto text-xs">
              {quickSections.map((sec) => {
                const isActive = activeSectionId === sec.id
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => scrollToSection(sec.id)}
                    className={`shrink-0 border-b-2 py-2 transition ${
                      isActive
                        ? 'border-blue-700 font-semibold text-blue-700'
                        : 'border-transparent text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    {sec.label}
                  </button>
                )
              })}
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
