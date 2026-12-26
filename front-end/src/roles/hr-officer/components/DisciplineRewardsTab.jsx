import { useState, useEffect, useMemo } from 'react'
import {
  Award, AlertTriangle, Plus, Search, X, Info
} from 'lucide-react'
import LoadError from '@/shared/components/LoadError'
import StatsBar from '@/shared/components/StatsBar'
import { TABLE_CLASSES } from '@/shared/components/DataTable'
import EmployeePicker from '@/shared/components/EmployeePicker'
import { formatDate } from '@/roles/employee/data/positionHistory'
import {
  fetchAllDisciplineAndRewards,
  createDisciplineAndReward,
  updateDisciplineAndReward,
  deleteDisciplineAndReward,
} from '@/shared/api/disciplineRewardApi'
import { confirmDialog } from '@/shared/utils/confirmDialog'
import { formatDay } from '@/shared/utils/date'

const REWARD_CATEGORIES = [
  'Giấy khen của Thủ trưởng cơ quan',
  'Chiến sĩ thi đua cấp cơ sở',
  'Bằng khen của Bộ Giáo dục & Đào tạo',
  'Chiến sĩ thi đua cấp Bộ',
  'Bằng khen của Thủ tướng Chính phủ',
  'Huân chương Lao động hạng Ba',
]

const DISCIPLINE_CATEGORIES = [
  { value: 'Khiển trách', postponed: { CONG_CHUC: '6 tháng', VIEN_CHUC: '3 tháng' } },
  { value: 'Cảnh cáo', postponed: { CONG_CHUC: '6 tháng', VIEN_CHUC: '6 tháng' } },
  { value: 'Cách chức', postponed: { CONG_CHUC: '12 tháng', VIEN_CHUC: '12 tháng' } },
  { value: 'Buộc thôi việc' },
]

/** Chưa biết là công chức hay viên chức mà hai mức khác nhau thì ghi cả hai. */
function disciplineLabel({ value, postponed }, staffCategory) {
  if (!postponed) return value
  const { CONG_CHUC: civilServant, VIEN_CHUC: publicEmployee } = postponed
  const months = postponed[staffCategory]
    || (civilServant === publicEmployee ? publicEmployee : `${publicEmployee}, công chức ${civilServant}`)
  return `${value} (kéo dài nâng lương ${months})`
}

/** Quyết định kỷ luật có hiệu lực 12 tháng. Ngày 29/02 thì hết vào 28/02 năm sau, như backend. */
function disciplineEnd(effectiveDate) {
  if (!effectiveDate) return ''
  const [year, month, day] = effectiveDate.split('-')
  const lastDay = month === '02' && day === '29' ? '28' : day
  return `${String(Number(year) + 1).padStart(4, '0')}-${month}-${lastDay}`
}

function emptyDecision() {
  const today = new Date().toISOString().slice(0, 10)
  return {
    recordType: 'REWARD',
    category: 'Chiến sĩ thi đua cấp cơ sở',
    decisionNumber: '',
    decisionDate: today,
    effectiveDate: today,
    expirationDate: '',
    reason: '',
    signerName: '',
  }
}

export default function DisciplineRewardsTab({ token, showToast, units }) {
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [filterType, setFilterType] = useState('ALL') // ALL, REWARD, DISCIPLINE, ACTIVE_DISCIPLINE
  const [searchTerm, setSearchTerm] = useState('')

  // Modal lập hoặc sửa quyết định, editing là quyết định đang sửa
  const [showModal, setShowModal] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [editing, setEditing] = useState(null)
  const [employee, setEmployee] = useState(null)
  const [formData, setFormData] = useState(emptyDecision)

  const loadData = async () => {
    try {
      setLoading(true)
      const data = await fetchAllDisciplineAndRewards('', token)
      setRecords(Array.isArray(data) ? data : [])
      setLoadError('')
    } catch (err) {
      console.error('Lỗi nạp khen thưởng kỷ luật:', err)
      setRecords([])
      setLoadError(err?.message || 'Lỗi máy chủ')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [token])

  const rewardCount = useMemo(() => records.filter((r) => r.recordType === 'REWARD').length, [records])
  const disciplineCount = useMemo(() => records.filter((r) => r.recordType === 'DISCIPLINE').length, [records])
  const activeDisciplineCount = useMemo(() => records.filter((r) => r.isActiveDiscipline).length, [records])

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      const matchSearch =
        !searchTerm ||
        (r.birthName && r.birthName.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (r.decisionNumber && r.decisionNumber.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (r.category && r.category.toLowerCase().includes(searchTerm.toLowerCase()))

      if (!matchSearch) return false

      if (filterType === 'REWARD') return r.recordType === 'REWARD'
      if (filterType === 'DISCIPLINE') return r.recordType === 'DISCIPLINE'
      if (filterType === 'ACTIVE_DISCIPLINE') return r.isActiveDiscipline
      return true
    })
  }, [records, filterType, searchTerm])

  const openCreate = () => {
    setEditing(null)
    setEmployee(null)
    setFormData(emptyDecision())
    setShowModal(true)
  }

  const openEdit = (record) => {
    setEditing(record)
    setEmployee(record)
    setFormData({
      recordType: record.recordType,
      category: record.category || '',
      decisionNumber: record.decisionNumber || '',
      decisionDate: record.decisionDate || '',
      effectiveDate: record.effectiveDate || '',
      expirationDate: record.expirationDate || '',
      reason: record.reason || '',
      signerName: record.signerName || '',
      attachmentUrl: record.attachmentUrl ?? null,
    })
    setShowModal(true)
  }

  const handleDelete = async (record) => {
    if (!(await confirmDialog(`Xóa quyết định ${record.decisionNumber} (${record.category}) của ${record.birthName} (${record.employeeCode})? Không thể khôi phục sau khi xóa.`, { danger: true }))) {
      return
    }
    try {
      await deleteDisciplineAndReward(record.recordId, token)
      showToast(`Đã xóa quyết định ${record.decisionNumber}`, 'success')
      loadData()
    } catch (err) {
      showToast('Lỗi khi xóa quyết định: ' + (err.message || 'Lỗi server'), 'error')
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
        expirationDate: formData.recordType === 'DISCIPLINE' ? formData.expirationDate || null : null,
      }
      if (editing) {
        await updateDisciplineAndReward(editing.recordId, payload, token)
      } else {
        await createDisciplineAndReward(payload, token)
      }
      const typeLabel = formData.recordType === 'REWARD' ? 'khen thưởng' : 'kỷ luật'
      showToast(`Đã ${editing ? 'cập nhật' : 'lập'} quyết định ${typeLabel} của ${employee.birthName}!`, 'success')
      setShowModal(false)
      loadData()
    } catch (err) {
      showToast('Lỗi lưu quyết định: ' + (err.message || 'Lỗi server'), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-2.5">
      {/* Quy chuẩn ràng buộc pháp lý */}
      <div className="border border-gray-300 border-l-4 border-l-amber-600 bg-white px-3.5 py-2 flex items-start gap-2.5 text-xs text-gray-800">
        <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-gray-900">Ràng buộc pháp lý: </span>
          <span>
            Theo NĐ 233/2026 và NĐ 335/2025, người bị kỷ luật trong năm đánh giá phải xếp loại <em>Không hoàn thành nhiệm vụ</em>; theo TT 03/2021/TT-BNV, người bị kỷ luật trong thời gian giữ bậc bị kéo dài nâng lương 3 tháng với viên chức bị khiển trách, 6 tháng với công chức bị khiển trách và mọi trường hợp cảnh cáo, 12 tháng khi bị cách chức.
          </span>
        </div>
      </div>

      {/* Inline StatsBar */}
      <StatsBar
        unknown={Boolean(loadError)}
        items={[
          { label: 'Quyết định khen thưởng', value: rewardCount, suffix: 'danh hiệu', boldValue: true },
          { label: 'Hồ sơ kỷ luật (lịch sử)', value: disciplineCount, suffix: 'quyết định' },
          {
            label: 'Đang thi hành kỷ luật',
            value: activeDisciplineCount,
            suffix: 'cán bộ bị ràng buộc',
            valueClass: activeDisciplineCount > 0 ? 'text-rose-700' : 'text-gray-900',
          },
        ]}
      />

      {/* Toolbar */}
      <div className="border border-gray-200 bg-white px-3 py-2 flex flex-col md:flex-row items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 w-full md:w-auto flex-wrap">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
            <input
              type="text"
              placeholder="Tìm theo tên cán bộ, số QĐ, hình thức..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-1 text-xs rounded-md border border-gray-300 focus:outline-none focus:border-blue-700"
            />
          </div>

          <div className="flex items-center gap-1">
            {[
              { key: 'ALL', label: 'Tất cả' },
              { key: 'REWARD', label: 'Khen thưởng' },
              { key: 'DISCIPLINE', label: 'Kỷ luật' },
              { key: 'ACTIVE_DISCIPLINE', label: 'Đang thi hành' },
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
          <span>Lập QĐ khen thưởng / kỷ luật</span>
        </button>
      </div>

      {/* Bảng danh sách */}
      <div className={TABLE_CLASSES.wrapper}>
        {loading ? (
          <div className="py-12 text-center text-gray-500 text-xs">
            Đang nạp danh sách khen thưởng &amp; kỷ luật...
          </div>
        ) : loadError ? (
          <LoadError what="danh sách khen thưởng, kỷ luật" message={loadError} />
        ) : filteredRecords.length === 0 ? (
          <div className="py-12 text-center text-gray-400 text-xs">
            Không có bản ghi khen thưởng hoặc kỷ luật nào phù hợp.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className={TABLE_CLASSES.table}>
              <thead>
                <tr className={TABLE_CLASSES.theadRow}>
                  <th className={TABLE_CLASSES.th}>Số quyết định</th>
                  <th className={TABLE_CLASSES.th}>Cán bộ tiếp nhận</th>
                  <th className={`${TABLE_CLASSES.th} text-center`}>Loại QĐ</th>
                  <th className={TABLE_CLASSES.th}>Hình thức / danh hiệu</th>
                  <th className={`${TABLE_CLASSES.th} text-center`}>Ngày ban hành</th>
                  <th className={TABLE_CLASSES.th}>Thời hiệu / hết hạn</th>
                  <th className={TABLE_CLASSES.th}>Lý do / hành vi</th>
                  <th className={TABLE_CLASSES.th}>Người ký</th>
                  <th className={`${TABLE_CLASSES.thLast} text-center`}>Thao tác</th>
                </tr>
              </thead>
              <tbody className={TABLE_CLASSES.tbody}>
                {filteredRecords.map((r) => {
                  const isReward = r.recordType === 'REWARD'
                  return (
                    <tr key={r.recordId} className={TABLE_CLASSES.tr}>
                      <td className={`${TABLE_CLASSES.td} font-semibold text-gray-900`}>{r.decisionNumber}</td>
                      <td className={TABLE_CLASSES.td}>
                        <div className="font-medium text-gray-900">{r.birthName}</div>
                        <div className="text-xs text-gray-500">{r.unitName} ({r.employeeCode})</div>
                      </td>
                      <td className={`${TABLE_CLASSES.td} text-center`}>
                        <span
                          className={`inline-block px-1.5 py-0 rounded-md font-medium text-xs border leading-5 ${
                            isReward ? 'bg-gray-100 text-gray-800 border-gray-300' : 'bg-rose-50 text-rose-700 border-rose-300'
                          }`}
                        >
                          {r.recordTypeLabel}
                        </span>
                      </td>
                      <td className={`${TABLE_CLASSES.td} font-medium text-gray-900`}>{r.category}</td>
                      <td className={`${TABLE_CLASSES.td} text-center font-mono text-xs text-gray-600 tabular-nums`}>{formatDate(r.decisionDate)}</td>
                      <td className={`${TABLE_CLASSES.td} text-xs`}>
                        {isReward ? (
                          <span className="text-gray-400">Vĩnh viễn</span>
                        ) : r.isActiveDiscipline ? (
                          <span className="inline-flex items-center gap-1 font-medium text-rose-700 bg-rose-50 px-1.5 py-0 rounded-md border border-rose-300 leading-5">
                            <AlertTriangle className="w-3 h-3 text-rose-600" />
                            Đến {formatDay(r.expirationDate)}
                          </span>
                        ) : (
                          <span className="text-gray-500">Đã hết hiệu lực ({formatDate(r.expirationDate)})</span>
                        )}
                      </td>
                      <td className={`${TABLE_CLASSES.td} max-w-xs truncate text-xs text-gray-600`} title={r.reason}>
                        {r.reason}
                      </td>
                      <td className={`${TABLE_CLASSES.td} text-xs text-gray-600`}>{r.signerName || 'Thủ trưởng cơ quan'}</td>
                      <td className={`${TABLE_CLASSES.tdLast} whitespace-nowrap text-center text-xs`}>
                        <button
                          type="button"
                          onClick={() => openEdit(r)}
                          className="font-medium text-blue-700 hover:underline"
                        >
                          Sửa
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(r)}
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

      {/* Modal lập hoặc sửa quyết định */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-lg rounded-md bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Award className="w-5 h-5 text-blue-600" />
                <span>{editing ? 'Sửa quyết định' : 'Lập quyết định'} khen thưởng / kỷ luật</span>
              </h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Cán bộ *</label>
                <EmployeePicker value={employee} onChange={setEmployee} token={token} units={units} />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Loại bản ghi *</label>
                <select
                  value={formData.recordType}
                  onChange={(e) => {
                    const newType = e.target.value
                    setFormData({
                      ...formData,
                      recordType: newType,
                      category: newType === 'REWARD' ? 'Chiến sĩ thi đua cấp cơ sở' : 'Khiển trách',
                      expirationDate: newType === 'REWARD' ? '' : disciplineEnd(formData.effectiveDate),
                    })
                  }}
                  className="w-full px-3 py-2 rounded-md border border-slate-200 focus:outline-none focus:border-blue-500 font-bold"
                >
                  <option value="REWARD">KHEN THƯỞNG</option>
                  <option value="DISCIPLINE">KỶ LUẬT</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Hình thức / danh hiệu *</label>
                {formData.recordType === 'REWARD' ? (
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-md border border-slate-200 focus:outline-none focus:border-blue-500 font-medium"
                  >
                    {/* Danh hiệu cũ không có trong danh sách vẫn phải giữ nguyên khi sửa */}
                    {formData.category && !REWARD_CATEGORIES.includes(formData.category) ? (
                      <option value={formData.category}>{formData.category}</option>
                    ) : null}
                    {REWARD_CATEGORIES.map((category) => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                ) : (
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-md border border-rose-300 bg-rose-50/50 text-rose-900 font-bold focus:outline-none focus:border-rose-500"
                  >
                    {formData.category && !DISCIPLINE_CATEGORIES.some((option) => option.value === formData.category) ? (
                      <option value={formData.category}>{formData.category}</option>
                    ) : null}
                    {DISCIPLINE_CATEGORIES.map((option) => (
                      <option key={option.value} value={option.value}>{disciplineLabel(option, employee?.staffCategory)}</option>
                    ))}
                  </select>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Số quyết định *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ví dụ: 88/QĐ-KT hoặc 15/QĐ-KL"
                    value={formData.decisionNumber}
                    onChange={(e) => setFormData({ ...formData, decisionNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-md border border-slate-200 focus:outline-none focus:border-blue-500 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Đại diện người ký</label>
                  <input
                    type="text"
                    value={formData.signerName}
                    onChange={(e) => setFormData({ ...formData, signerName: e.target.value })}
                    className="w-full px-3 py-2 rounded-md border border-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Ngày ban hành *</label>
                  <input
                    type="date"
                    required
                    value={formData.decisionDate}
                    onChange={(e) => setFormData({ ...formData, decisionDate: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-md border border-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Ngày hiệu lực *</label>
                  <input
                    type="date"
                    required
                    value={formData.effectiveDate}
                    onChange={(e) => setFormData({
                      ...formData,
                      effectiveDate: e.target.value,
                      expirationDate: formData.recordType === 'DISCIPLINE' ? disciplineEnd(e.target.value) : '',
                    })}
                    className="w-full px-2.5 py-1.5 rounded-md border border-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Ngày hết hiệu lực</label>
                  <input
                    type="date"
                    disabled={formData.recordType === 'REWARD'}
                    min={formData.effectiveDate || undefined}
                    max={disciplineEnd(formData.effectiveDate) || undefined}
                    value={formData.expirationDate}
                    onChange={(e) => setFormData({ ...formData, expirationDate: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-md border border-slate-200 focus:outline-none focus:border-blue-500 disabled:bg-slate-100"
                  />
                </div>
              </div>

              {formData.recordType === 'DISCIPLINE' ? (
                <p className="text-xs text-slate-500">
                  Quyết định kỷ luật có hiệu lực 12 tháng. Chỉ chọn ngày sớm hơn khi có quyết định kỷ luật mới, vì quyết định cũ hết hiệu lực từ ngày quyết định mới có hiệu lực.
                </p>
              ) : null}

              <div>
                <label className="block font-bold text-slate-700 mb-1">Lý do / hành vi cụ thể *</label>
                <textarea
                  rows="3"
                  required
                  placeholder="Mô tả thành tích đạt được hoặc hành vi vi phạm..."
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  className="w-full px-3 py-2 rounded-md border border-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-md bg-blue-700 text-white hover:bg-blue-800 font-bold shadow-xs disabled:opacity-50"
                >
                  {submitting ? 'Đang lưu...' : editing ? 'Lưu thay đổi' : 'Ban hành quyết định'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
