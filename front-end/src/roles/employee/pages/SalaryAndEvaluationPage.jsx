import { useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import EnterpriseHeader from '@/shared/components/EnterpriseHeader'
import LoadError from '@/shared/components/LoadError'
import StatsBar from '@/shared/components/StatsBar'
import { TABLE_CLASSES } from '@/shared/components/DataTable'
import { useAuth } from '@/shared/auth/useAuth'
import { apiRequest } from '@/shared/api/http'
import { fetchSalaryHistories } from '@/shared/api/salaryApi'
import { fetchContractsByEmployee } from '@/shared/api/contractApi'
import { fetchDisciplineAndRewardsByEmployee } from '@/shared/api/disciplineRewardApi'
import { resolveEmployeeId } from '../api/personalProfileApi'

function formatDate(val) {
  if (!val) return '—'
  const [y, m, d] = String(val).slice(0, 10).split('-')
  if (!y || !m || !d) return String(val)
  return `${d}/${m}/${y}`
}

const CONTRACT_TYPE_LABELS = {
  KHONG_XAC_DINH_THOI_HAN: 'Không xác định thời hạn',
  XAC_DINH_THOI_HAN: 'Xác định thời hạn',
  THU_VIEC: 'Thử việc / tập sự (loại cũ)',
  HOP_DONG_KHOAN: 'Hợp đồng khoán',
}

export default function SalaryAndEvaluationPage() {
  const { user, token } = useAuth()
  const [activeTab, setActiveTab] = useState('SALARY')
  const [salaries, setSalaries] = useState([])
  const [contracts, setContracts] = useState([])
  const [evaluations, setEvaluations] = useState([])
  const [disciplineRewards, setDisciplineRewards] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  // Lỗi tải của từng phần, một phần lỗi thì các phần khác vẫn hiện
  const [partErrors, setPartErrors] = useState({})
  const [reloadTick, setReloadTick] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function loadAll() {
      if (!token) {
        setLoading(false)
        return
      }
      setLoading(true)
      setError('')
      try {
        let empId = Number(user?.employeeId)
        if (!Number.isInteger(empId) || empId <= 0) {
          empId = await resolveEmployeeId(user, token, controller.signal)
        }
        if (!active) return
        if (!empId) {
          setError('Không xác định được mã hồ sơ cán bộ của tài khoản hiện tại.')
          setLoading(false)
          return
        }

        const [salRes, conRes, evalRes, drRes] = await Promise.allSettled([
          fetchSalaryHistories(empId, token, controller.signal),
          fetchContractsByEmployee(empId, token, controller.signal),
          apiRequest(`/api/unit-manager/evaluations/employee/${empId}`, { token, signal: controller.signal }),
          fetchDisciplineAndRewardsByEmployee(empId, token, controller.signal),
        ])

        if (!active) return
        const listOf = (result) => (Array.isArray(result.value) ? result.value : [])
        const errorOf = (result) => (result.status === 'rejected' ? result.reason?.message || 'Lỗi máy chủ' : '')
        setSalaries(listOf(salRes))
        setContracts(listOf(conRes))
        setEvaluations(listOf(evalRes))
        setDisciplineRewards(listOf(drRes))
        setPartErrors({
          SALARY: errorOf(salRes),
          CONTRACTS: errorOf(conRes),
          EVALUATIONS: errorOf(evalRes),
          DISCIPLINE: errorOf(drRes),
        })
      } catch (err) {
        if (!active || err?.name === 'AbortError') return
        setError(err?.message || 'Không thể tải dữ liệu lương và thi đua.')
      } finally {
        if (active) setLoading(false)
      }
    }

    loadAll()
    return () => {
      active = false
      controller.abort()
    }
  }, [user, token, reloadTick])

  const latestSalary = salaries[0] || null
  const latestEvaluation = evaluations[0] || null

  const countOf = (id, list) => (partErrors[id] ? 'lỗi tải' : list.length)
  const emptyValue = (id) => (partErrors[id] ? 'Lỗi tải' : 'Chưa có')

  const tabs = [
    { id: 'SALARY', label: `Quá trình lương (${countOf('SALARY', salaries)})` },
    { id: 'EVALUATIONS', label: `Đánh giá Thi đua (${countOf('EVALUATIONS', evaluations)})` },
    { id: 'CONTRACTS', label: `Hợp đồng làm việc (${countOf('CONTRACTS', contracts)})` },
    { id: 'DISCIPLINE', label: `Khen thưởng & Kỷ luật (${countOf('DISCIPLINE', disciplineRewards)})` },
  ]

  return (
    <div className="min-h-screen bg-gray-50/50">
      <EnterpriseHeader
        title="Lương, Hợp đồng & Kết quả Thi đua"
        subtitle="Tra cứu quá trình nâng bậc lương, hợp đồng làm việc, khen thưởng/kỷ luật và xếp loại chất lượng hằng năm (chỉ đọc)"
        actions={
          <button
            type="button"
            disabled={loading}
            onClick={() => setReloadTick((v) => v + 1)}
            className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>
        }
      />

      <main className="px-4 py-3 sm:px-6">
        <div className="space-y-3">
          <StatsBar
            items={[
              {
                label: 'Hệ số lương hiện hưởng',
                value: latestSalary?.coefficient != null ? String(latestSalary.coefficient) : emptyValue('SALARY'),
                boldValue: true,
              },
              {
                label: 'Bậc / Ngạch',
                value: latestSalary ? `${latestSalary.grade || '—'} (${latestSalary.rankCode || '—'})` : '—',
              },
              {
                label: 'Dự kiến nâng bậc tiếp theo',
                value: latestSalary?.nextPayRiseDate ? formatDate(latestSalary.nextPayRiseDate) : '—',
              },
              {
                label: 'Xếp loại gần nhất',
                value: latestEvaluation?.classificationLabel || emptyValue('EVALUATIONS'),
              },
            ]}
          />

          {error ? (
            <div className="border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800">{error}</div>
          ) : null}

          {/* Thanh tab gạch chân */}
          <div className="flex items-center gap-5 overflow-x-auto border-b border-gray-200 bg-white px-3 text-xs">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`shrink-0 border-b-2 py-2.5 transition ${
                  activeTab === tab.id
                    ? 'border-blue-700 font-semibold text-blue-700'
                    : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Nội dung theo từng tab */}
          {loading ? (
            <div className="border border-gray-200 bg-white py-10 text-center text-xs text-gray-500">
              Đang tải dữ liệu...
            </div>
          ) : activeTab === 'SALARY' ? (
            <div className={TABLE_CLASSES.wrapper}>
              {partErrors.SALARY ? (
                <LoadError what="quá trình lương" message={partErrors.SALARY} />
              ) : salaries.length === 0 ? (
                <div className="py-10 text-center text-xs text-gray-500">Chưa có dữ liệu quá trình lương.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className={TABLE_CLASSES.table}>
                    <thead>
                      <tr className={TABLE_CLASSES.theadRow}>
                        <th className={TABLE_CLASSES.th}>Ngày hưởng</th>
                        <th className={TABLE_CLASSES.th}>Ngạch / Mã ngạch</th>
                        <th className={`${TABLE_CLASSES.th} text-center`}>Bậc</th>
                        <th className={`${TABLE_CLASSES.th} text-right`}>Hệ số lương</th>
                        <th className={`${TABLE_CLASSES.th} text-right`}>Phụ cấp</th>
                        <th className={TABLE_CLASSES.th}>Số quyết định</th>
                        <th className={TABLE_CLASSES.th}>Dự kiến nâng bậc</th>
                        <th className={TABLE_CLASSES.thLast}>Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody className={TABLE_CLASSES.tbody}>
                      {salaries.map((s) => (
                        <tr key={s.salaryHistoryId} className={TABLE_CLASSES.tr}>
                          <td className={`${TABLE_CLASSES.td} font-mono text-xs text-gray-800 tabular-nums`}>{formatDate(s.monthYear)}</td>
                          <td className={TABLE_CLASSES.td}>
                            <div className="font-medium text-gray-900">{s.rankName || s.rankCode || '—'}</div>
                            {s.rankCode ? <div className="text-[11px] text-gray-500 font-mono">{s.rankCode}</div> : null}
                          </td>
                          <td className={`${TABLE_CLASSES.td} text-center font-medium text-gray-800`}>{s.grade || '—'}</td>
                          <td className={`${TABLE_CLASSES.td} text-right font-semibold text-gray-900 tabular-nums`}>{s.coefficient ?? '—'}</td>
                          <td className={`${TABLE_CLASSES.td} text-right text-gray-700 tabular-nums`}>{s.allowanceCoefficient ?? '0'}</td>
                          <td className={`${TABLE_CLASSES.td} text-xs text-gray-700`}>{s.decisionNumber || '—'}</td>
                          <td className={`${TABLE_CLASSES.td} font-mono text-xs text-gray-700 tabular-nums`}>{formatDate(s.nextPayRiseDate)}</td>
                          <td className={TABLE_CLASSES.tdLast}>
                            <span className="inline-block rounded-sm border border-gray-300 bg-gray-100 px-1.5 py-0 text-[11px] font-medium text-gray-700 leading-5">
                              {s.statusLabel || 'Đang hưởng'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : activeTab === 'EVALUATIONS' ? (
            <div className={TABLE_CLASSES.wrapper}>
              {partErrors.EVALUATIONS ? (
                <LoadError what="kết quả thi đua" message={partErrors.EVALUATIONS} />
              ) : evaluations.length === 0 ? (
                <div className="py-10 text-center text-xs text-gray-500">Chưa có kết quả đánh giá thi đua.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className={TABLE_CLASSES.table}>
                    <thead>
                      <tr className={TABLE_CLASSES.theadRow}>
                        <th className={`${TABLE_CLASSES.th} w-24 text-center`}>Năm</th>
                        <th className={TABLE_CLASSES.th}>Mức xếp loại chất lượng</th>
                        <th className={`${TABLE_CLASSES.th} text-center`}>Điểm</th>
                        <th className={TABLE_CLASSES.th}>Trạng thái phê duyệt</th>
                        <th className={TABLE_CLASSES.th}>Người đánh giá</th>
                        <th className={TABLE_CLASSES.thLast}>Nhận xét / Ghi chú</th>
                      </tr>
                    </thead>
                    <tbody className={TABLE_CLASSES.tbody}>
                      {evaluations.map((ev) => (
                        <tr key={ev.evaluationId} className={TABLE_CLASSES.tr}>
                          <td className={`${TABLE_CLASSES.td} text-center font-semibold text-gray-900 tabular-nums`}>{ev.evaluationYear}</td>
                          <td className={`${TABLE_CLASSES.td} font-medium text-gray-900`}>{ev.classificationLabel}</td>
                          <td className={`${TABLE_CLASSES.td} text-center tabular-nums`}>
                            {ev.generalScore != null ? Number(ev.generalScore) + Number(ev.resultScore) : '—'}
                          </td>
                          <td className={TABLE_CLASSES.td}>
                            <span
                              className={`inline-block rounded-sm border px-1.5 py-0 text-[11px] font-medium leading-5 ${
                                ev.status === 'APPROVED'
                                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                                  : ev.status === 'REJECTED'
                                  ? 'border-rose-300 bg-rose-50 text-rose-700'
                                  : 'border-gray-300 bg-gray-100 text-gray-700'
                              }`}
                            >
                              {ev.statusLabel}
                            </span>
                          </td>
                          <td className={`${TABLE_CLASSES.td} text-xs text-gray-700`}>{ev.evaluatedByName || 'Trưởng đơn vị'}</td>
                          <td className={`${TABLE_CLASSES.tdLast} text-xs text-gray-600`}>{ev.note || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : activeTab === 'CONTRACTS' ? (
            <div className={TABLE_CLASSES.wrapper}>
              {partErrors.CONTRACTS ? (
                <LoadError what="hợp đồng" message={partErrors.CONTRACTS} />
              ) : contracts.length === 0 ? (
                <div className="py-10 text-center text-xs text-gray-500">Chưa có dữ liệu hợp đồng làm việc.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className={TABLE_CLASSES.table}>
                    <thead>
                      <tr className={TABLE_CLASSES.theadRow}>
                        <th className={TABLE_CLASSES.th}>Số hợp đồng</th>
                        <th className={TABLE_CLASSES.th}>Loại hợp đồng</th>
                        <th className={`${TABLE_CLASSES.th} text-center`}>Ngày hiệu lực</th>
                        <th className={`${TABLE_CLASSES.th} text-center`}>Ngày hết hạn</th>
                        <th className={TABLE_CLASSES.thLast}>Người ký</th>
                      </tr>
                    </thead>
                    <tbody className={TABLE_CLASSES.tbody}>
                      {contracts.map((c) => (
                        <tr key={c.contractId} className={TABLE_CLASSES.tr}>
                          <td className={`${TABLE_CLASSES.td} font-semibold text-gray-900`}>{c.contractNumber || '—'}</td>
                          <td className={`${TABLE_CLASSES.td} text-gray-800`}>
                            {CONTRACT_TYPE_LABELS[c.contractType] || c.contractType || '—'}
                          </td>
                          <td className={`${TABLE_CLASSES.td} text-center font-mono text-xs text-gray-700 tabular-nums`}>{formatDate(c.effectiveDate)}</td>
                          <td className={`${TABLE_CLASSES.td} text-center font-mono text-xs text-gray-700 tabular-nums`}>
                            {c.expirationDate ? formatDate(c.expirationDate) : 'Vô thời hạn'}
                          </td>
                          <td className={`${TABLE_CLASSES.tdLast} text-xs text-gray-700`}>{c.signerName || 'Thủ trưởng Cơ quan'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : (
            <div className={TABLE_CLASSES.wrapper}>
              {partErrors.DISCIPLINE ? (
                <LoadError what="khen thưởng, kỷ luật" message={partErrors.DISCIPLINE} />
              ) : disciplineRewards.length === 0 ? (
                <div className="py-10 text-center text-xs text-gray-500">Chưa có quyết định khen thưởng hoặc kỷ luật.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className={TABLE_CLASSES.table}>
                    <thead>
                      <tr className={TABLE_CLASSES.theadRow}>
                        <th className={TABLE_CLASSES.th}>Số quyết định</th>
                        <th className={TABLE_CLASSES.th}>Loại</th>
                        <th className={TABLE_CLASSES.th}>Hình thức / Danh hiệu</th>
                        <th className={`${TABLE_CLASSES.th} text-center`}>Ngày ban hành</th>
                        <th className={TABLE_CLASSES.thLast}>Lý do</th>
                      </tr>
                    </thead>
                    <tbody className={TABLE_CLASSES.tbody}>
                      {disciplineRewards.map((r) => (
                        <tr key={r.recordId} className={TABLE_CLASSES.tr}>
                          <td className={`${TABLE_CLASSES.td} font-semibold text-gray-900`}>{r.decisionNumber}</td>
                          <td className={TABLE_CLASSES.td}>
                            <span
                              className={`inline-block rounded-sm border px-1.5 py-0 text-[11px] font-medium leading-5 ${
                                r.recordType === 'REWARD'
                                  ? 'border-gray-300 bg-gray-100 text-gray-800'
                                  : 'border-rose-300 bg-rose-50 text-rose-700'
                              }`}
                            >
                              {r.recordTypeLabel || (r.recordType === 'REWARD' ? 'Khen thưởng' : 'Kỷ luật')}
                            </span>
                          </td>
                          <td className={`${TABLE_CLASSES.td} font-medium text-gray-900`}>{r.category}</td>
                          <td className={`${TABLE_CLASSES.td} text-center font-mono text-xs text-gray-700 tabular-nums`}>{formatDate(r.decisionDate)}</td>
                          <td className={`${TABLE_CLASSES.tdLast} text-xs text-gray-600`}>{r.reason || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
