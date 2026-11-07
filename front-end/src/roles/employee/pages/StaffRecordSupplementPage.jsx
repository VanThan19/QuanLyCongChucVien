import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  Ban,
  Check,
  Clock3,
  Eye,
  FilePlus2,
  Filter,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import PageHeader from '@/shared/components/PageHeader'
import { useAuth } from '@/shared/auth/useAuth'
import { resolveEmployeeId } from '../api/personalProfileApi'
import {
  cancelProfileUpdateRequest,
  createProfileUpdateRequest,
  getProfileUpdateRequests,
} from '../api/profileUpdateRequestApi'
import SupplementRequestDetails from '../components/SupplementRequestDetails'
import SupplementRequestModal from '../components/SupplementRequestModal'
import AiCertificateScannerModal from '../components/AiCertificateScannerModal'

const breadcrumbs = [
  { label: 'Trang chủ', to: '/', icon: 'home' },
  { label: 'Hồ sơ cá nhân', to: '/employee/ho-so-ca-nhan', icon: 'profile' },
  { label: 'Bổ sung lý lịch viên chức', icon: 'profile', current: true },
]

const filterTabs = ['Tất cả', 'Chờ duyệt', 'Đã duyệt', 'Từ chối', 'Đã hủy']

const statusStyles = {
  'Chờ duyệt': 'border-amber-200 bg-amber-50 text-amber-700',
  'Đã duyệt': 'border-emerald-200 bg-emerald-50 text-emerald-700',
  'Từ chối': 'border-rose-200 bg-rose-50 text-rose-700',
  'Đã hủy': 'border-slate-200 bg-slate-100 text-slate-600',
}

function formatDate(value) {
  if (!value) return '—'
  const [year, month, day] = value.split('-')
  if (!year || !month || !day) return value
  return `${day}/${month}/${year}`
}

function StatusBadge({ status }) {
  let Icon = Clock3
  if (status === 'Đã duyệt') Icon = Check
  else if (status === 'Từ chối') Icon = X
  else if (status === 'Đã hủy') Icon = Ban

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${
        statusStyles[status] || statusStyles['Đã hủy']
      }`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {status}
    </span>
  )
}

export default function StaffRecordSupplementPage() {
  const { user, token } = useAuth()
  const [employeeId, setEmployeeId] = useState(null)
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [cancellingId, setCancellingId] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isAiModalOpen, setIsAiModalOpen] = useState(false)
  const [aiInitialValues, setAiInitialValues] = useState(null)
  const [selectedRequest, setSelectedRequest] = useState(null)
  const [activeFilter, setActiveFilter] = useState('Tất cả')
  const [searchTerm, setSearchTerm] = useState('')
  const [notice, setNotice] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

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
      const data = await getProfileUpdateRequests(empId, token, signal)
      setRequests(data)
    } catch (err) {
      if (err?.name === 'AbortError') return
      setErrorMessage(err?.message || 'Không thể tải danh sách yêu cầu bổ sung lý lịch.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    loadData(controller.signal)

    return () => {
      controller.abort()
    }
  }, [user, token])

  async function handleCreateRequest(formData) {
    if (!employeeId) {
      setErrorMessage('Chưa xác định được mã cán bộ để gửi yêu cầu.')
      return
    }

    setSubmitting(true)
    setNotice('')
    setErrorMessage('')

    try {
      const created = await createProfileUpdateRequest(employeeId, formData, token)
      setRequests((current) => [created, ...current])
      setIsModalOpen(false)
      setNotice('Yêu cầu bổ sung lý lịch đã được gửi thành công và đang chờ xét duyệt.')
    } catch (err) {
      setErrorMessage(err?.message || 'Có lỗi xảy ra khi gửi yêu cầu bổ sung.')
    } finally {
      setSubmitting(false)
    }
  }

  function handleApplyAiData(parsedResult) {
    setAiInitialValues({
      field: 'Quá trình đào tạo',
      currentValue: 'Chưa có thông tin bổ sung',
      requestedValue: `${parsedResult.certificateName} do ${parsedResult.issuer} cấp ngày ${parsedResult.issueDate}. Số hiệu: ${parsedResult.certificateNumber}. Chuyên ngành: ${parsedResult.major}. Xếp loại: ${parsedResult.degreeClassification}.`,
      reason: 'Bổ sung văn bằng / chứng chỉ mới đạt được theo kết quả bóc tách tự động của Trợ lý AI OCR.',
    })
    setIsModalOpen(true)
  }

  async function handleCancelRequest(requestId) {
    setCancellingId(requestId)
    setNotice('')
    setErrorMessage('')
    try {
      await cancelProfileUpdateRequest(requestId, token)
      setRequests((current) =>
        current.map((item) => (item.id === requestId ? { ...item, status: 'Đã hủy', rawStatus: 'CANCELLED' } : item)),
      )
      if (selectedRequest?.id === requestId) {
        setSelectedRequest((current) => (current ? { ...current, status: 'Đã hủy', rawStatus: 'CANCELLED' } : null))
      }
      setNotice('Đã hủy yêu cầu bổ sung lý lịch thành công.')
    } catch (err) {
      setErrorMessage(err?.message || 'Có lỗi xảy ra khi hủy yêu cầu bổ sung.')
    } finally {
      setCancellingId('')
    }
  }

  const filteredRequests = requests.filter((item) => {
    const matchStatus = activeFilter === 'Tất cả' || item.status === activeFilter
    if (!matchStatus) return false

    if (!searchTerm.trim()) return true
    const term = searchTerm.toLowerCase()
    return (
      item.field?.toLowerCase().includes(term) ||
      item.requestedValue?.toLowerCase().includes(term) ||
      item.reason?.toLowerCase().includes(term) ||
      item.title?.toLowerCase().includes(term)
    )
  })

  return (
    <div className="page-canvas min-h-screen">
      <PageHeader items={breadcrumbs} />
      <main className="px-4 py-6 sm:px-6 sm:py-8">
        <div className="mx-auto max-w-6xl">
          {/* Header Trang */}
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Link
                to="/employee/ho-so-ca-nhan"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-brand"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Hồ sơ cá nhân
              </Link>
              <div className="mt-3">
                <p className="text-xs font-semibold tracking-wide text-brand uppercase">HỒ SƠ VIÊN CHỨC</p>
                <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                  Bổ sung lý lịch viên chức
                </h1>
                <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
                  Gửi đề xuất điều chỉnh thông tin lý lịch (Mẫu 2C). Đơn vị quản lý nhân sự sẽ xem xét và phản hồi.
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => loadData()}
                title="Tải lại danh sách"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span className="hidden sm:inline">Làm mới</span>
              </button>
              <button
                type="button"
                disabled={loading || !employeeId}
                onClick={() => {
                  setNotice('')
                  setErrorMessage('')
                  setAiInitialValues(null)
                  setIsModalOpen(true)
                }}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                Tạo yêu cầu bổ sung
              </button>
              <button
                type="button"
                disabled={loading || !employeeId}
                onClick={() => setIsAiModalOpen(true)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-purple-500/20 transition hover:from-purple-700 hover:to-indigo-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                title="Bóc tách tự động thông tin chứng chỉ bằng AI"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Quét Bằng Bằng AI</span>
              </button>
            </div>
          </div>

          {/* Thông báo thành công */}
          {notice ? (
            <div
              role="status"
              className="mb-5 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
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
              className="mb-5 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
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

          {/* Thanh công cụ tìm kiếm & bộ lọc */}
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {/* Bộ lọc trạng thái tabs */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 uppercase">
                <Filter className="h-3.5 w-3.5" aria-hidden="true" />
                Lọc:
              </span>
              {filterTabs.map((tab) => {
                const isActive = activeFilter === tab
                const count =
                  tab === 'Tất cả'
                    ? requests.length
                    : requests.filter((r) => r.status === tab).length

                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveFilter(tab)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      isActive
                        ? 'bg-brand text-white shadow-xs'
                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {tab}
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[10px] font-semibold ${
                        isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                )
              })}
            </div>

            {/* Ô tìm kiếm từ khóa */}
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Tìm nội dung yêu cầu..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pr-3 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-brand focus:ring-1 focus:ring-brand focus:outline-none"
              />
              {searchTerm ? (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
          </div>

          {/* Danh sách yêu cầu đã gửi */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col gap-1 border-b border-slate-100 px-5 py-4 sm:px-6">
              <h2 className="font-semibold text-slate-900">Danh sách yêu cầu bổ sung đã gửi</h2>
              <p className="text-xs text-slate-500">
                Theo dõi tiến độ xét duyệt và nhận xét từ đơn vị quản lý nhân sự.
              </p>
            </div>

            {loading ? (
              <div className="flex flex-col items-center justify-center py-16 text-slate-500">
                <Loader2 className="h-8 w-8 animate-spin text-brand" />
                <p className="mt-3 text-sm font-medium">Đang tải danh sách yêu cầu bổ sung...</p>
              </div>
            ) : filteredRequests.length ? (
              <ul className="divide-y divide-slate-100">
                {filteredRequests.map((request) => {
                  const isPending = request.status === 'Chờ duyệt' || request.rawStatus === 'PENDING'
                  const isCancelling = cancellingId === request.id

                  return (
                    <li
                      key={request.id}
                      className="flex flex-col gap-3 px-5 py-4 transition hover:bg-slate-50/50 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold text-slate-900">{request.field}</h3>
                          <StatusBadge status={request.status} />
                        </div>
                        <p className="mt-1 line-clamp-2 text-sm text-slate-700">
                          {request.requestedValue}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                          <span>Ngày gửi: {formatDate(request.submittedAt)}</span>
                          {request.reason ? (
                            <span>• Lý do: {request.reason}</span>
                          ) : null}
                          {request.reviewerNote ? (
                            <span className="font-medium text-amber-700">
                              • Đã có phản hồi từ nhân sự
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2 self-start sm:self-center">
                        {isPending ? (
                          <button
                            type="button"
                            disabled={isCancelling}
                            onClick={() => handleCancelRequest(request.id)}
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-rose-600 transition hover:border-rose-300 hover:bg-rose-50 disabled:opacity-50"
                          >
                            {isCancelling ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                            ) : (
                              <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            Hủy yêu cầu
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => setSelectedRequest(request)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-brand hover:bg-blue-50 hover:text-brand focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Xem chi tiết
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <div className="px-6 py-14 text-center">
                <FilePlus2 className="mx-auto h-10 w-10 text-slate-300" aria-hidden="true" />
                <p className="mt-3 text-sm font-medium text-slate-800">Chưa có yêu cầu bổ sung nào</p>
                <p className="mt-1 text-xs text-slate-500">
                  {searchTerm
                    ? `Không tìm thấy yêu cầu phù hợp với từ khóa "${searchTerm}".`
                    : activeFilter === 'Tất cả'
                    ? 'Bạn chưa gửi yêu cầu đề nghị bổ sung lý lịch nào.'
                    : `Không có yêu cầu nào có trạng thái "${activeFilter}".`}
                </p>
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Modal tạo yêu cầu bổ sung */}
      <SupplementRequestModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleCreateRequest}
        submitting={submitting}
        initialValues={aiInitialValues}
      />

      {/* Modal Quét Văn Bằng Bằng AI */}
      <AiCertificateScannerModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        onApplyParsedData={handleApplyAiData}
      />

      {/* Modal / Drawer xem chi tiết yêu cầu & phản hồi */}
      <SupplementRequestDetails
        request={selectedRequest}
        onClose={() => setSelectedRequest(null)}
        onCancelRequest={handleCancelRequest}
        cancelling={cancellingId === selectedRequest?.id}
      />
    </div>
  )
}
