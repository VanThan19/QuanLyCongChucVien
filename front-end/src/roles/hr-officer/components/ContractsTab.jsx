import { useState, useEffect, useMemo } from 'react'
import {
  FileText, Plus, Search, X
} from 'lucide-react'
import LoadError from '@/shared/components/LoadError'
import StatsBar from '@/shared/components/StatsBar'
import { TABLE_CLASSES } from '@/shared/components/DataTable'
import EmployeePicker from '@/shared/components/EmployeePicker'
import { formatDate } from '@/roles/employee/data/positionHistory'
import {
  fetchAllContracts,
  fetchExpiringContractWarnings,
  createContract,
  updateContract,
  deleteContract,
} from '@/shared/api/contractApi'
import { confirmDialog } from '@/shared/utils/confirmDialog'

function emptyContract() {
  const today = new Date().toISOString().slice(0, 10)
  return {
    contractNumber: '',
    contractType: 'XAC_DINH_THOI_HAN',
    signDate: today,
    effectiveDate: today,
    expirationDate: '',
    positionTitle: 'Giảng viên',
    signerName: 'Thủ trưởng Cơ Quan',
    signerPosition: 'Thủ trưởng cơ quan',
    notes: 'Ký mới hợp đồng làm việc',
  }
}

export default function ContractsTab({ token, showToast, units }) {
  const [warnings, setWarnings] = useState([])
  const [allContracts, setAllContracts] = useState([])
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [filterType, setFilterType] = useState('ALL') // ALL, EXPIRING, EXPIRED, INDEFINITE
  const [searchTerm, setSearchTerm] = useState('')

  // Modal lập hoặc sửa hợp đồng, editing là hợp đồng đang sửa
  const [showModal, setShowModal] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [editing, setEditing] = useState(null)
  const [employee, setEmployee] = useState(null)
  const [formData, setFormData] = useState(emptyContract)
  // Hợp đồng đang sửa không mang loại cán bộ, nên hợp đồng ký từ khi còn là viên chức vẫn sửa được
  const isCivilServant = employee?.staffCategory === 'CONG_CHUC'

  const loadData = async () => {
    try {
      setLoading(true)
      const [warningRes, contractsRes] = await Promise.all([
        fetchExpiringContractWarnings(90, null, token),
        fetchAllContracts(token),
      ])
      setWarnings(Array.isArray(warningRes) ? warningRes : [])
      setAllContracts(Array.isArray(contractsRes) ? contractsRes : [])
      setLoadError('')
    } catch (err) {
      console.error('Lỗi nạp dữ liệu hợp đồng:', err)
      setWarnings([])
      setAllContracts([])
      setLoadError(err?.message || 'Lỗi máy chủ')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [token])

  // KPI stats
  const expiredCount = useMemo(() => warnings.filter((w) => w.warningLevel === 'EXPIRED').length, [warnings])
  const expiring30Count = useMemo(() => warnings.filter((w) => w.warningLevel === 'EXPIRING_30').length, [warnings])
  const expiring60Count = useMemo(() => warnings.filter((w) => w.warningLevel === 'EXPIRING_60').length, [warnings])
  const indefiniteCount = useMemo(() => allContracts.filter((c) => c.contractType === 'KHONG_XAC_DINH_THOI_HAN').length, [allContracts])

  const filteredContracts = useMemo(() => {
    return allContracts.filter((c) => {
      const matchSearch =
        !searchTerm ||
        (c.birthName && c.birthName.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (c.contractNumber && c.contractNumber.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (c.employeeCode && c.employeeCode.toLowerCase().includes(searchTerm.toLowerCase()))

      if (!matchSearch) return false

      if (filterType === 'EXPIRED') {
        return c.expirationDate && new Date(c.expirationDate) < new Date()
      }
      if (filterType === 'EXPIRING') {
        if (!c.expirationDate) return false
        const days = (new Date(c.expirationDate) - new Date()) / (1000 * 60 * 60 * 24)
        return days >= 0 && days <= 60
      }
      if (filterType === 'INDEFINITE') {
        return c.contractType === 'KHONG_XAC_DINH_THOI_HAN'
      }
      return true
    })
  }, [allContracts, filterType, searchTerm])

  const openCreate = () => {
    setEditing(null)
    setEmployee(null)
    setFormData(emptyContract())
    setShowModal(true)
  }

  const openEdit = (contract) => {
    setEditing(contract)
    setEmployee(contract)
    setFormData({
      contractNumber: contract.contractNumber || '',
      contractType: contract.contractType,
      signDate: contract.signDate || '',
      effectiveDate: contract.effectiveDate || '',
      expirationDate: contract.expirationDate || '',
      positionTitle: contract.positionTitle || '',
      signerName: contract.signerName || '',
      signerPosition: contract.signerPosition || '',
      notes: contract.notes || '',
      attachmentUrl: contract.attachmentUrl ?? null,
      status: contract.status,
    })
    setShowModal(true)
  }

  const handleDelete = async (contract) => {
    if (!(await confirmDialog(`Xóa hợp đồng số ${contract.contractNumber} của ${contract.birthName} (${contract.employeeCode})? Không thể khôi phục sau khi xóa.`, { danger: true }))) {
      return
    }
    try {
      await deleteContract(contract.contractId, token)
      showToast(`Đã xóa hợp đồng số ${contract.contractNumber}`, 'success')
      loadData()
    } catch (err) {
      showToast('Lỗi khi xóa hợp đồng: ' + (err.message || 'Lỗi server'), 'error')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!employee) {
      showToast('Vui lòng chọn cán bộ trong danh sách tìm được!', 'error')
      return
    }

    try {
      setSubmitting(true)
      const payload = {
        ...formData,
        employeeId: employee.employeeId,
        expirationDate: formData.contractType === 'KHONG_XAC_DINH_THOI_HAN' ? null : formData.expirationDate || null,
      }
      if (editing) {
        await updateContract(editing.contractId, payload, token)
      } else {
        await createContract(payload, token)
      }
      showToast(
        editing
          ? `Đã cập nhật hợp đồng của ${employee.birthName}!`
          : `Đã lập hợp đồng cho ${employee.birthName}!`,
        'success'
      )
      setShowModal(false)
      loadData()
    } catch (err) {
      showToast('Lỗi khi lưu hợp đồng: ' + (err.message || 'Lỗi server'), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-2.5">
      {/* Thống kê Hợp đồng inline */}
      <StatsBar
        unknown={Boolean(loadError)}
        items={[
          {
            label: 'Quá hạn cần gia hạn',
            value: expiredCount,
            suffix: 'HĐ',
            boldValue: true,
            valueClass: expiredCount > 0 ? 'text-rose-700' : 'text-gray-900',
          },
          { label: 'Hết hạn ≤30 ngày', value: expiring30Count, suffix: 'HĐ' },
          { label: 'Hết hạn ≤60 ngày', value: expiring60Count, suffix: 'HĐ' },
          { label: 'Không xác định thời hạn', value: indefiniteCount, suffix: 'viên chức' },
        ]}
      />

      {/* Toolbar */}
      <div className="border border-gray-200 bg-white px-3 py-2 flex flex-col md:flex-row items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 w-full md:w-auto flex-wrap">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
            <input
              type="text"
              placeholder="Tìm theo tên cán bộ, số HĐ..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-1 text-xs rounded-md border border-gray-300 focus:outline-none focus:border-blue-700"
            />
          </div>

          <div className="flex items-center gap-1">
            {[
              { key: 'ALL', label: 'Tất cả' },
              { key: 'EXPIRING', label: 'Sắp hết hạn' },
              { key: 'EXPIRED', label: 'Đã hết hạn' },
              { key: 'INDEFINITE', label: 'Dài hạn' },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setFilterType(tab.key)}
                className={`px-2.5 py-1 text-xs rounded-md font-medium transition ${
                  filterType === tab.key
                    ? 'bg-blue-700 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={openCreate}
          className="inline-flex items-center gap-1 bg-blue-700 text-white hover:bg-blue-800 px-3 py-1.5 rounded-md text-xs font-medium transition shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Lập hợp đồng mới</span>
        </button>
      </div>

      {/* Bảng danh sách hợp đồng */}
      <div className={TABLE_CLASSES.wrapper}>
        {loading ? (
          <div className="py-12 text-center text-gray-500 text-xs">
            Đang nạp hồ sơ hợp đồng lao động...
          </div>
        ) : loadError ? (
          <LoadError what="danh sách hợp đồng" message={loadError} />
        ) : filteredContracts.length === 0 ? (
          <div className="py-12 text-center text-gray-400 text-xs">
            Không tìm thấy bản ghi hợp đồng nào phù hợp.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className={TABLE_CLASSES.table}>
              <thead>
                <tr className={TABLE_CLASSES.theadRow}>
                  <th className={TABLE_CLASSES.th}>Số Hợp Đồng</th>
                  <th className={TABLE_CLASSES.th}>Cán Bộ</th>
                  <th className={TABLE_CLASSES.th}>Đơn Vị Trực Thuộc</th>
                  <th className={TABLE_CLASSES.th}>Loại Hợp Đồng</th>
                  <th className={`${TABLE_CLASSES.th} text-center`}>Ngày Hiệu Lực</th>
                  <th className={`${TABLE_CLASSES.th} text-center`}>Ngày Hết Hạn</th>
                  <th className={`${TABLE_CLASSES.th} text-center`}>Tình Trạng</th>
                  <th className={TABLE_CLASSES.th}>Người Ký</th>
                  <th className={`${TABLE_CLASSES.thLast} text-center`}>Thao Tác</th>
                </tr>
              </thead>
              <tbody className={TABLE_CLASSES.tbody}>
                {filteredContracts.map((c) => {
                  const isIndefinite = c.contractType === 'KHONG_XAC_DINH_THOI_HAN' || !c.expirationDate
                  let badge = (
                    <span className="inline-block px-1.5 py-0 rounded-md text-xs font-medium bg-gray-100 text-gray-700 border border-gray-300 leading-5">
                      Vô thời hạn
                    </span>
                  )

                  if (!isIndefinite) {
                    const days = Math.round((new Date(c.expirationDate) - new Date()) / (1000 * 60 * 60 * 24))
                    if (days < 0) {
                      badge = (
                        <span className="inline-block px-1.5 py-0 rounded-md text-xs font-medium bg-rose-50 text-rose-700 border border-rose-300 leading-5">
                          Quá hạn {Math.abs(days)}d
                        </span>
                      )
                    } else if (days <= 30) {
                      badge = (
                        <span className="inline-block px-1.5 py-0 rounded-md text-xs font-medium bg-amber-50 text-amber-800 border border-amber-300 leading-5">
                          Còn {days} ngày
                        </span>
                      )
                    } else if (days <= 60) {
                      badge = (
                        <span className="inline-block px-1.5 py-0 rounded-md text-xs font-medium bg-gray-100 text-gray-800 border border-gray-300 leading-5">
                          Còn {days} ngày
                        </span>
                      )
                    } else {
                      badge = (
                        <span className="inline-block px-1.5 py-0 rounded-md text-xs font-medium bg-gray-100 text-gray-600 border border-gray-200 leading-5">
                          Còn {Math.round(days / 30)} tháng
                        </span>
                      )
                    }
                  }

                  return (
                    <tr key={c.contractId} className={TABLE_CLASSES.tr}>
                      <td className={`${TABLE_CLASSES.td} font-semibold text-gray-900`}>{c.contractNumber}</td>
                      <td className={TABLE_CLASSES.td}>
                        <div className="font-medium text-gray-900">{c.birthName}</div>
                        <div className="text-xs text-gray-500 font-mono">Mã CB: {c.employeeCode || c.employeeId}</div>
                      </td>
                      <td className={`${TABLE_CLASSES.td} text-xs text-gray-700`}>{c.unitName || 'Chưa xác định'}</td>
                      <td className={`${TABLE_CLASSES.td} text-xs text-gray-700`}>
                        {c.contractTypeName}
                      </td>
                      <td className={`${TABLE_CLASSES.td} text-center font-mono text-xs text-gray-600 tabular-nums`}>{formatDate(c.effectiveDate)}</td>
                      <td className={`${TABLE_CLASSES.td} text-center font-mono text-xs text-gray-600 tabular-nums`}>
                        {formatDate(c.expirationDate) || 'Không thời hạn'}
                      </td>
                      <td className={`${TABLE_CLASSES.td} text-center`}>{badge}</td>
                      <td className={`${TABLE_CLASSES.td} text-xs text-gray-600`}>{c.signerName || 'Thủ trưởng Cơ Quan'}</td>
                      <td className={`${TABLE_CLASSES.tdLast} whitespace-nowrap text-center text-xs`}>
                        <button
                          type="button"
                          onClick={() => openEdit(c)}
                          className="font-medium text-blue-700 hover:underline"
                        >
                          Sửa
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(c)}
                          className="ml-3 font-medium text-rose-700 hover:underline"
                        >
                          Xóa
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal lập hoặc sửa hợp đồng */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-lg rounded-md bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" />
                <span>{editing ? 'Sửa Hợp Đồng' : 'Ký Hợp Đồng Làm Việc / Lao Động Mới'}</span>
              </h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Cán Bộ *</label>
                <EmployeePicker value={employee} onChange={setEmployee} token={token} units={units} />
                {isCivilServant ? (
                  <p role="alert" className="mt-1.5 font-medium text-amber-700">
                    Cán bộ này là công chức, làm việc theo quyết định tuyển dụng, bổ nhiệm nên không lập hợp đồng làm việc.
                  </p>
                ) : null}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Số Hợp Đồng *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ví dụ: 204/HĐLV-ĐHV"
                    value={formData.contractNumber}
                    onChange={(e) => setFormData({ ...formData, contractNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-md border border-slate-200 focus:outline-none focus:border-blue-500 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Loại Hợp Đồng *</label>
                  <select
                    value={formData.contractType}
                    onChange={(e) => setFormData({ ...formData, contractType: e.target.value })}
                    className="w-full px-3 py-2 rounded-md border border-slate-200 focus:outline-none focus:border-blue-500 font-medium"
                  >
                    {/* Hợp đồng thử việc lập từ trước vẫn mở sửa được, không lập mới loại này */}
                    {editing?.contractType === 'THU_VIEC' ? (
                      <option value="THU_VIEC">Thử việc / tập sự (loại cũ)</option>
                    ) : null}
                    <option value="XAC_DINH_THOI_HAN">Hợp đồng làm việc xác định thời hạn</option>
                    <option value="KHONG_XAC_DINH_THOI_HAN">Hợp đồng làm việc không xác định thời hạn</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Ngày Ký *</label>
                  <input
                    type="date"
                    required
                    value={formData.signDate}
                    onChange={(e) => setFormData({ ...formData, signDate: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-md border border-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Ngày Có Hiệu Lực *</label>
                  <input
                    type="date"
                    required
                    value={formData.effectiveDate}
                    onChange={(e) => setFormData({ ...formData, effectiveDate: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-md border border-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Ngày Hết Hạn{formData.contractType === 'XAC_DINH_THOI_HAN' ? ' *' : ''}
                  </label>
                  <input
                    type="date"
                    required={formData.contractType === 'XAC_DINH_THOI_HAN'}
                    min={formData.effectiveDate || undefined}
                    disabled={formData.contractType === 'KHONG_XAC_DINH_THOI_HAN'}
                    value={formData.expirationDate}
                    onChange={(e) => setFormData({ ...formData, expirationDate: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-md border border-slate-200 focus:outline-none focus:border-blue-500 disabled:bg-slate-100"
                  />
                </div>
              </div>

              {formData.contractType === 'XAC_DINH_THOI_HAN' ? (
                <p className="text-xs text-slate-500">
                  Từ 01/7/2026 thời hạn theo pháp luật lao động, tối đa 36 tháng. Hợp đồng ký trước đó từ 12 đến 60 tháng.
                </p>
              ) : null}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Vị Trí / Chức Danh</label>
                  <input
                    type="text"
                    value={formData.positionTitle}
                    onChange={(e) => setFormData({ ...formData, positionTitle: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-md border border-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Đại Diện Người Ký</label>
                  <input
                    type="text"
                    value={formData.signerName}
                    onChange={(e) => setFormData({ ...formData, signerName: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-md border border-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Ghi Chú</label>
                <textarea
                  rows="2"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-md border border-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Hủy Bỏ
                </button>
                <button
                  type="submit"
                  disabled={submitting || isCivilServant}
                  className="px-5 py-2 rounded-md bg-blue-700 text-white hover:bg-blue-800 font-bold shadow-xs disabled:opacity-50"
                >
                  {submitting ? 'Đang lưu...' : 'Lưu Hợp Đồng'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
