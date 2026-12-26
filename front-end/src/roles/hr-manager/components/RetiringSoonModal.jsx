import { useState, useEffect, useMemo } from 'react'
import { X, Calendar, Download, RefreshCw, Search, Building2, AlertTriangle } from 'lucide-react'
import { formatDate } from '@/roles/employee/data/positionHistory'
import LoadError from '@/shared/components/LoadError'
import { fetchRetiringSoonEmployees } from '../api/hrManagerApi'

export default function RetiringSoonModal({ isOpen, onClose, token }) {
  const [retiringList, setRetiringList] = useState([])
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [selectedUnit, setSelectedUnit] = useState('ALL')
  const [keyword, setKeyword] = useState('')
  const [yearFilter, setYearFilter] = useState('ALL') // ALL, 1, 2, 3

  useEffect(() => {
    if (isOpen) {
      setLoading(true)
      setLoadError('')
      fetchRetiringSoonEmployees(token)
        .then((res) => setRetiringList(Array.isArray(res) ? res : []))
        .catch((err) => {
          setRetiringList([])
          setLoadError(err?.message || 'Lỗi máy chủ')
        })
        .finally(() => setLoading(false))
    }
  }, [isOpen, token])

  // Lấy danh sách các đơn vị duy nhất có cán bộ nghỉ hưu
  const units = useMemo(() => {
    const map = new Map()
    retiringList.forEach((r) => {
      if (r.unitId) map.set(r.unitId, r.unitName)
    })
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }))
  }, [retiringList])

  // Lọc dữ liệu
  const filteredList = useMemo(() => {
    return retiringList.filter((item) => {
      const matchUnit = selectedUnit === 'ALL' || String(item.unitId) === selectedUnit
      const matchYear =
        yearFilter === 'ALL' ||
        (yearFilter === '1' && item.yearsLeft <= 1) ||
        (yearFilter === '2' && item.yearsLeft === 2) ||
        (yearFilter === '3' && item.yearsLeft === 3)
      const kw = keyword.trim().toLowerCase()
      const matchKeyword =
        !kw ||
        item.birthName?.toLowerCase().includes(kw) ||
        item.employeeCode?.toLowerCase().includes(kw) ||
        item.currentPosition?.toLowerCase().includes(kw)
      return matchUnit && matchYear && matchKeyword
    })
  }, [retiringList, selectedUnit, yearFilter, keyword])

  // Xuất file Excel
  const handleExportExcel = () => {
    if (!filteredList.length) return
    const headers = [
      'STT',
      'Mã Cán Bộ',
      'Họ và Tên',
      'Giới Tính',
      'Ngày Sinh',
      'Tuổi Hiện Tại',
      'Đơn Vị Công Tác',
      'Chức Vụ Hiện Tại',
      'Học Vị',
      'Tuổi Nghỉ Hưu',
      'Ngày Nghỉ Hưu',
      'Thời Gian Còn Lại'
    ]
    const rows = filteredList.map((item, idx) => [
      idx + 1,
      item.employeeCode || '',
      `"${item.birthName || ''}"`,
      item.gender || '',
      item.dateOfBirth || '',
      item.currentAge,
      `"${item.unitName || ''}"`,
      `"${item.currentPosition || ''}"`,
      `"${item.highestQualification || ''}"`,
      item.retirementAgeLabel,
      formatDate(item.retirementDate),
      item.timeLeftLabel
    ])

    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `Ke_Hoach_Nghi_Huu_Toan_Truong_${new Date().getFullYear()}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 text-white">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl backdrop-blur-md">
              <Calendar className="w-5 h-5 text-amber-100" />
            </div>
            <div>
              <h3 className="text-base font-bold">Kế Hoạch & Quy Hoạch Cán Bộ Cận Nghỉ Hưu Toàn Cơ Quan</h3>
              <p className="text-xs text-amber-100">
                Cán bộ còn ≤ 3 năm công tác hoặc đã quá tuổi. Tuổi nghỉ hưu tăng dần theo tháng sinh (NĐ 135/2020/NĐ-CP)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filters */}
        <div className="p-4 bg-slate-50 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            {/* Lọc đơn vị */}
            <div className="flex items-center gap-1.5 bg-white border border-slate-200 px-3 py-1.5 rounded-xl text-xs">
              <Building2 className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={selectedUnit}
                onChange={(e) => setSelectedUnit(e.target.value)}
                className="bg-transparent outline-none font-medium text-slate-700"
              >
                <option value="ALL">Tất cả đơn vị ({retiringList.length} cán bộ)</option>
                {units.map((u) => (
                  <option key={u.id} value={String(u.id)}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Lọc thời gian còn lại */}
            <div className="flex items-center gap-1 bg-white border border-slate-200 p-1 rounded-xl text-xs">
              {[
                { key: 'ALL', label: 'Tất cả (≤ 3 năm)' },
                { key: '1', label: 'Cấp bách (≤ 1 năm, quá tuổi)' },
                { key: '2', label: 'Còn 1 - 2 năm' },
                { key: '3', label: 'Còn 2 - 3 năm' },
              ].map((btn) => (
                <button
                  key={btn.key}
                  onClick={() => setYearFilter(btn.key)}
                  className={`px-2.5 py-1 rounded-lg font-medium transition ${
                    yearFilter === btn.key
                      ? 'bg-amber-600 text-white font-semibold shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>

            {/* Tìm kiếm */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2 pointer-events-none" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Tìm họ tên, chức vụ..."
                className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 outline-none w-44"
              />
            </div>
          </div>

          <button
            onClick={handleExportExcel}
            disabled={filteredList.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-xs transition disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Xuất Excel Danh Sách</span>
          </button>
        </div>

        {/* Content Table */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="py-20 text-center text-slate-400 flex flex-col items-center justify-center gap-3">
              <RefreshCw className="w-7 h-7 animate-spin text-amber-600" />
              <p className="text-sm">Đang rà soát độ tuổi cán bộ toàn cơ quan...</p>
            </div>
          ) : loadError ? (
            <LoadError what="danh sách cận nghỉ hưu" message={loadError} />
          ) : filteredList.length === 0 ? (
            <div className="py-16 text-center text-slate-400">
              Không có cán bộ nào cận tuổi nghỉ hưu theo điều kiện đã chọn.
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-slate-100 border-b border-slate-200 text-slate-600 font-semibold uppercase">
                <tr>
                  <th className="py-3 px-4">Cán Bộ</th>
                  <th className="py-3 px-4">Đơn Vị</th>
                  <th className="py-3 px-4">Chức Vụ / Học Vị</th>
                  <th className="py-3 px-4 text-center">Năm Sinh / Tuổi</th>
                  <th className="py-3 px-4 text-center">Tuổi Nghỉ Hưu</th>
                  <th className="py-3 px-4 text-center">Ngày Nghỉ Hưu</th>
                  <th className="py-3 px-4 text-center">Thời Gian Còn Lại</th>
                  <th className="py-3 px-4 text-center">Đề Xuất Quy Hoạch</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredList.map((emp) => {
                  const isUrgent = emp.yearsLeft <= 1
                  return (
                    <tr
                      key={emp.employeeId}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isUrgent ? 'bg-rose-50/30' : ''
                      }`}
                    >
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-800 text-sm">{emp.birthName}</div>
                        <div className="text-slate-400 font-mono text-[11px]">{emp.employeeCode}</div>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-700">
                        {emp.unitName}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-blue-700">{emp.currentPosition}</div>
                        <div className="text-slate-400 text-[11px]">{emp.highestQualification || 'Đại học'}</div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="font-bold text-slate-800">{emp.dateOfBirth || '—'}</span>
                        <div className="text-slate-500 font-semibold">{emp.currentAge} tuổi</div>
                      </td>
                      <td className="py-3 px-4 text-center text-slate-600">
                        {emp.retirementAgeLabel} ({emp.gender === 'Nữ' ? 'Nữ' : 'Nam'})
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-slate-800">
                        {formatDate(emp.retirementDate)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {emp.yearsLeft <= 0 ? (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700">
                            {emp.timeLeftLabel}
                          </span>
                        ) : isUrgent ? (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700 animate-pulse flex items-center justify-center gap-1 w-max mx-auto">
                            <AlertTriangle className="w-3 h-3" />
                            {emp.timeLeftLabel} (Cấp bách)
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800">
                            {emp.timeLeftLabel}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {isUrgent ? (
                          <span className="text-[11px] font-semibold text-rose-600">
                            Lập quy hoạch bổ nhiệm mới
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-500">
                            Đang theo dõi kế thừa
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-100 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
          <div>
            Tổng số cán bộ cận tuổi: <span className="font-bold text-slate-800">{filteredList.length}</span> người
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-medium rounded-xl transition"
          >
            Đóng cửa sổ
          </button>
        </div>
      </div>
    </div>
  )
}

