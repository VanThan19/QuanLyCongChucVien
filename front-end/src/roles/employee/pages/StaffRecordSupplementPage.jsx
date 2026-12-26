import { useEffect, useState } from 'react'
import {
  FilePlus2,
  Filter,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import EnterpriseHeader from '@/shared/components/EnterpriseHeader'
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

const filterTabs = ['Tất cả', 'Chờ duyệt', 'Đã duyệt', 'Từ chối', 'Đã hủy']

const statusStyles = {
  'Chờ duyệt': 'border-amber-300 bg-amber-50 text-amber-800',
  'Đã duyệt': 'border-emerald-300 bg-emerald-50 text-emerald-800',
  'Từ chối': 'border-rose-300 bg-rose-50 text-rose-800',
  'Đã hủy': 'border-gray-300 bg-gray-100 text-gray-700',
}

function formatDate(value) {
  if (!value) return '—'
  const [year, month, day] = value.split('-')
  if (!year || !month || !day) return value
  return `${day}/${month}/${year}`
}

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center rounded-sm border px-1.5 py-0.5 text-[11px] font-medium ${
        statusStyles[status] || statusStyles['Đã hủy']
      }`}
    >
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
    const mismatchFlag =
      parsedResult?.ownerMatched === false
        ? ` [Cảnh báo: Chưa khớp họ tên chủ sở hữu (${parsedResult.ownerExpectedName || 'hồ sơ hiện tại'}) — cần đối chiếu bản gốc]`
        : ''
    setErrorMessage('')
    setAiInitialValues({
      field: 'Quá trình đào tạo',
      fromAi: true,
      data: {
        certificate: parsedResult.certificateName || '',
        schoolName: parsedResult.issuer || '',
        major: parsedResult.major || '',
        toDate: parsedResult.issueDate || '',
        notes: [
          parsedResult.certificateNumber && `Số hiệu: ${parsedResult.certificateNumber}.`,
          parsedResult.degreeClassification && `Xếp loại: ${parsedResult.degreeClassification}.`,
        ].filter(Boolean).join(' '),
      },
      reason: `Bổ sung văn bằng / chứng chỉ (AI đọc từ tệp, đã kiểm tra lại).${mismatchFlag}`,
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
    <div className="min-h-screen bg-gray-50/50">
      <EnterpriseHeader
        title="Bổ sung lý lịch"
        subtitle="Gửi đề xuất điều chỉnh thông tin lý lịch (Mẫu 2C). Đơn vị quản lý nhân sự sẽ xem xét và phản hồi."
        actions={
          <>
            <button
              type="button"
              disabled={loading}
              onClick={() => loadData()}
              title="Tải lại danh sách"
              className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span className="hidden sm:inline">Làm mới</span>
            </button>
            <button
              type="button"
              disabled={loading || !employeeId}
              onClick={() => setIsAiModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
              title="Gửi ảnh hoặc PDF tới Google Gemini để đọc, bạn kiểm tra lại trước khi gửi"
            >
              <Sparkles className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
              <span>Quét văn bằng bằng AI</span>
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
              className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
              Tạo yêu cầu bổ sung
            </button>
          </>
        }
      />
      <main className="px-4 py-4 sm:px-6">
        <div className="mx-auto max-w-6xl">
          {/* Thông báo thành công */}
          {notice ? (
            <div
              role="status"
              className="mb-3 flex items-center justify-between border border-emerald-300 bg-emerald-50 px-3 py-2 text-[13px] text-emerald-800"
            >
              <span>{notice}</span>
              <button
                type="button"
                onClick={() => setNotice('')}
                className="text-xs font-medium hover:underline"
              >
                Đóng
              </button>
            </div>
          ) : null}

          {/* Thông báo lỗi */}
          {errorMessage ? (
            <div
              role="alert"
              className="mb-3 flex items-center justify-between border border-red-300 bg-red-50 px-3 py-2 text-[13px] text-red-800"
            >
              <span>{errorMessage}</span>
              <button
                type="button"
                onClick={() => setErrorMessage('')}
                className="text-xs font-medium hover:underline"
              >
                Đóng
              </button>
            </div>
          ) : null}

          {/* Thanh công cụ tìm kiếm & bộ lọc */}
          <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            {/* Bộ lọc trạng thái tabs */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 inline-flex items-center gap-1 text-xs font-medium text-gray-500 uppercase">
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
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                      isActive
                        ? 'bg-blue-700 text-white'
                        : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {tab}
                    <span
                      className={`rounded-sm px-1 text-[11px] font-medium ${
                        isActive ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'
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
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Tìm nội dung yêu cầu..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-md border border-gray-300 bg-white py-1.5 pr-7 pl-8 text-xs text-gray-900 placeholder:text-gray-400 focus:border-blue-700 focus:ring-1 focus:ring-blue-700 focus:outline-none"
              />
              {searchTerm ? (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute top-1/2 right-2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
          </div>

          {/* Danh sách yêu cầu đã gửi */}
          <section className="overflow-hidden border border-gray-200 bg-white">
            <div className="flex flex-col gap-0.5 border-b border-gray-200 bg-gray-100 px-4 py-2">
              <h2 className="text-[13px] font-semibold text-gray-800">Danh sách yêu cầu bổ sung đã gửi</h2>
              <p className="text-xs text-gray-500">
                Theo dõi tiến độ xét duyệt và nhận xét từ đơn vị quản lý nhân sự.
              </p>
            </div>

            {loading ? (
              <div className="flex flex-col items-center justify-center py-12 text-gray-500">
                <Loader2 className="h-6 w-6 animate-spin text-blue-700" />
                <p className="mt-2.5 text-[13px]">Đang tải danh sách yêu cầu bổ sung...</p>
              </div>
            ) : filteredRequests.length ? (
              <ul className="divide-y divide-gray-200">
                {filteredRequests.map((request) => {
                  const isPending = request.status === 'Chờ duyệt' || request.rawStatus === 'PENDING'
                  const isCancelling = cancellingId === request.id

                  return (
                    <li
                      key={request.id}
                      className="flex flex-col gap-2 px-4 py-3 hover:bg-gray-50/70 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-[13px] font-semibold text-gray-900">{request.field}</h3>
                          <StatusBadge status={request.status} />
                        </div>
                        <div className="mt-1.5 grid grid-cols-1 gap-2 border border-gray-200 bg-gray-50/60 p-2 text-xs sm:grid-cols-2">
                          <div>
                            <span className="text-[11px] font-medium text-gray-500">Trước (Hiện tại):</span>
                            <p className="mt-0.5 text-gray-700 line-through decoration-gray-400">
                              {request.currentValue || 'Chưa có thông tin'}
                            </p>
                          </div>
                          <div className="border-t border-gray-200 pt-1.5 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-2.5">
                            <span className="text-[11px] font-medium text-blue-700">Sau (Đề xuất mới):</span>
                            <p className="mt-0.5 font-medium text-gray-900">{request.requestedValue}</p>
                          </div>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-gray-500">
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

                      <div className="flex shrink-0 items-center gap-3 self-start text-[13px] sm:self-center">
                        {isPending ? (
                          <button
                            type="button"
                            disabled={isCancelling}
                            onClick={() => handleCancelRequest(request.id)}
                            className="inline-flex items-center gap-1 font-medium text-red-600 hover:underline disabled:opacity-50"
                          >
                            {isCancelling ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                            ) : null}
                            Hủy yêu cầu
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => setSelectedRequest(request)}
                          className="font-medium text-blue-700 hover:underline"
                        >
                          Xem chi tiết
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <div className="px-4 py-12 text-center">
                <FilePlus2 className="mx-auto h-8 w-8 text-gray-300" aria-hidden="true" />
                <p className="mt-2.5 text-[13px] font-medium text-gray-800">Chưa có yêu cầu bổ sung nào</p>
                <p className="mt-1 text-xs text-gray-500">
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
        submitError={errorMessage}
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
