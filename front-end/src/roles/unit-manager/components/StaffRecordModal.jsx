import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  X,
  FileDown,
  Printer,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  FileText,
} from 'lucide-react'
import { useAuth } from '@/shared/auth/useAuth'
import { useToast } from '@/shared/toast/ToastContext'
import { getStaffRecord } from '@/roles/employee/api/staffRecordApi'
import { fetchPortraitBlob } from '@/roles/employee/api/personalProfileApi'
import StaffRecordDocument from '@/roles/employee/components/StaffRecordDocument'
import { exportStaffRecordToWord } from '@/roles/employee/utils/exportStaffRecordWord'
import { DocumentSkeleton } from '@/shared/components/Skeleton'

// Hộp được gắn thẳng vào body: khi in chỉ cần ẩn ứng dụng phía sau, hồ sơ chảy đủ các trang
const printStyles = `
  @media print {
    #root,
    .staff-record-no-print {
      display: none !important;
    }
    .staff-record-overlay {
      position: static !important;
      display: block !important;
      background: white !important;
    }
    .staff-record-overlay main {
      overflow: visible !important;
      padding: 0 !important;
      background: white !important;
    }
    .staff-record-print-root {
      padding: 0 !important;
      border: 0 !important;
      box-shadow: none !important;
    }
    @page {
      size: A4 portrait;
      margin: 12mm 15mm 12mm 15mm;
    }
  }
`

export default function StaffRecordModal({
  staff,
  staffList = [],
  onSelectStaff,
  isOpen,
  onClose,
  unitName = '',
}) {
  const { token } = useAuth()
  const toast = useToast()

  const [recordData, setRecordData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const portraitUrlRef = useRef(null)

  // Find index in staffList to support Next/Previous navigation
  const currentIndex = staffList.findIndex(
    (item) => item.employeeId === staff?.employeeId
  )
  const hasPrev = currentIndex > 0
  const hasNext = currentIndex >= 0 && currentIndex < staffList.length - 1

  const handlePrev = () => {
    if (hasPrev && onSelectStaff) {
      onSelectStaff(staffList[currentIndex - 1])
    }
  }

  const handleNext = () => {
    if (hasNext && onSelectStaff) {
      onSelectStaff(staffList[currentIndex + 1])
    }
  }

  const loadRecord = async (signal) => {
    if (!staff?.employeeId) return
    setLoading(true)
    setError(null)
    try {
      const data = await getStaffRecord(staff.employeeId, token, signal)

      // Check portrait
      if (!data.profile.portrait && !data.profile.portraitPhoto) {
        try {
          const blobUrl = await fetchPortraitBlob(staff.employeeId, token, signal)
          if (blobUrl) {
            if (portraitUrlRef.current) URL.revokeObjectURL(portraitUrlRef.current)
            portraitUrlRef.current = blobUrl
            data.profile.portrait = blobUrl
          }
        } catch {
          // ignore portrait fetch fail
        }
      }

      setRecordData(data)
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setError(err?.message || 'Không thể tải toàn văn sơ yếu lý lịch')
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!isOpen || !staff?.employeeId) return
    const controller = new AbortController()
    loadRecord(controller.signal)

    return () => {
      controller.abort()
      if (portraitUrlRef.current) {
        URL.revokeObjectURL(portraitUrlRef.current)
        portraitUrlRef.current = null
      }
    }
  }, [isOpen, staff?.employeeId])

  // Handle ESC key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!isOpen) return
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft' && hasPrev) handlePrev()
      if (e.key === 'ArrowRight' && hasNext) handleNext()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, hasPrev, hasNext])

  const handleExportWord = async () => {
    if (!recordData) {
      toast.error('Chưa có dữ liệu lý lịch để xuất file')
      return
    }
    try {
      await exportStaffRecordToWord(recordData)
      toast.success(
        `Đã xuất Sơ yếu lý lịch Mẫu 2C của cán bộ "${staff.fullName || staff.birthName}" ra file Word (.doc) thành công!`
      )
    } catch (err) {
      toast.error(err?.message || 'Không thể xuất file Word.')
    }
  }

  const handlePrint = () => {
    window.print()
  }

  if (!isOpen) return null

  return createPortal(
    <div className="staff-record-overlay fixed inset-0 z-50 flex flex-col bg-slate-900/60">
      <style>{printStyles}</style>

      {/* Top Navbar / Toolbar */}
      <header className="staff-record-no-print shrink-0 border-b border-slate-200 bg-white/95 px-4 py-3 shadow-xs sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          {/* Left: Info */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-blue-600 text-white shadow-xs">
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                  {staff?.fullName || staff?.birthName || 'Hồ sơ cán bộ'}
                </h2>
                {staff?.employeeCode && (
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-mono font-medium text-slate-700">
                    {staff.employeeCode}
                  </span>
                )}
                <span className="hidden sm:inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-200">
                  Mẫu 2C-BNV/2008
                </span>
              </div>
              <p className="text-xs text-slate-500 truncate">
                {staff?.currentPosition || 'Cán bộ'} • {unitName || 'Khoa / Đơn vị'}
              </p>
            </div>
          </div>

          {/* Center: Quick Staff Switcher */}
          {staffList.length > 1 && (
            <div className="hidden md:flex items-center gap-1 rounded-md bg-slate-100 p-1 border border-slate-200">
              <button
                type="button"
                onClick={handlePrev}
                disabled={!hasPrev}
                title="Cán bộ trước (Phím mũi tên Trái)"
                className="flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-white hover:shadow-2xs disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:shadow-none transition"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Trước</span>
              </button>
              <span className="px-2 text-xs font-semibold text-slate-500">
                {currentIndex + 1} / {staffList.length}
              </span>
              <button
                type="button"
                onClick={handleNext}
                disabled={!hasNext}
                title="Cán bộ tiếp (Phím mũi tên Phải)"
                className="flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-white hover:shadow-2xs disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:shadow-none transition"
              >
                <span>Sau</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Right: Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportWord}
              disabled={loading || !recordData}
              className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 active:scale-95 disabled:opacity-50 transition"
              title="Xuất hồ sơ sang file Microsoft Word chuẩn Mẫu 2C-BNV"
            >
              <FileDown className="h-4 w-4" />
              <span className="hidden sm:inline">Xuất file Word (.doc)</span>
              <span className="sm:hidden">Word</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              disabled={loading || !recordData}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 active:scale-95 disabled:opacity-50 transition"
              title="In trực tiếp hoặc Lưu file PDF khổ A4"
            >
              <Printer className="h-4 w-4 text-slate-500" />
              <span className="hidden sm:inline">In / PDF</span>
            </button>

            <button
              type="button"
              onClick={() => loadRecord()}
              disabled={loading}
              className="rounded-md border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-50 transition"
              title="Tải lại dữ liệu mới nhất"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-blue-600' : ''}`} />
            </button>

            <div className="h-6 w-px bg-slate-200 mx-1" />

            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
              title="Đóng (Esc)"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 bg-slate-100/80">
        <div className="mx-auto max-w-4xl">
          {loading ? (
            <div className="rounded-md bg-white p-8 shadow-xs border border-slate-200">
              <div className="flex items-center justify-center py-6 gap-3 text-slate-600">
                <RefreshCw className="h-5 w-5 animate-spin text-blue-600" />
                <span className="text-sm font-medium">
                  Đang nạp toàn văn Sơ yếu lý lịch cán bộ {staff?.fullName}...
                </span>
              </div>
              <DocumentSkeleton />
            </div>
          ) : error ? (
            <div className="rounded-md border border-rose-200 bg-white p-8 text-center shadow-xs">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600 mb-4">
                <AlertCircle className="h-6 w-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-1">
                Không thể tải toàn văn lý lịch
              </h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
                {error}
              </p>
              <div className="flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => loadRecord()}
                  className="rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition"
                >
                  Thử lại
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-md border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  Đóng
                </button>
              </div>
            </div>
          ) : recordData ? (
            <div className="staff-record-print-root rounded-md bg-white p-6 sm:p-10 shadow-sm border border-slate-200/80">
              <StaffRecordDocument data={recordData} />
            </div>
          ) : null}
        </div>
      </main>
    </div>,
    document.body
  )
}
