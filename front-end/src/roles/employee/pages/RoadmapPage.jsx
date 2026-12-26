import { useEffect, useState } from 'react'
import { useAuth } from '@/shared/auth/useAuth'
import EnterpriseHeader from '@/shared/components/EnterpriseHeader'
import { fetchRoadmap } from '@/shared/api/roadmapApi'
import { formatDate } from '@/shared/data/positionHistory'

const SCENARIOS = [
  ['NONE', 'Không giả định'],
  ['UNSATISFACTORY', 'Một năm xếp Không hoàn thành nhiệm vụ'],
  ['REPRIMAND', 'Bị khiển trách'],
  ['WARNING', 'Bị cảnh cáo'],
  ['DEMOTION', 'Bị cách chức'],
]

export default function RoadmapPage() {
  const { token } = useAuth()
  const [scenario, setScenario] = useState('NONE')
  const [result, setResult] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    fetchRoadmap(scenario, token, controller.signal)
      .then((data) => setResult({ scenario, data }))
      .catch((err) => {
        if (err.name !== 'AbortError') setResult({ scenario, error: err.message })
      })
    return () => controller.abort()
  }, [scenario, token])

  const loading = result?.scenario !== scenario
  const data = result?.data

  return (
    <div>
      <EnterpriseHeader title="Lộ trình của tôi" />
      <div className="mx-auto max-w-3xl space-y-4 p-4">
      <div>
        <p className="mt-1 text-xs text-gray-600">
          Các mốc được tính từ hồ sơ theo quy định hệ thống đang áp dụng. Đây là dự kiến, thời điểm chính thức theo
          quyết định của cơ quan.
        </p>
      </div>

      <label className="flex flex-wrap items-center gap-2 text-sm text-gray-700">
        Tính thử mốc nâng lương nếu:
        <select
          value={scenario}
          onChange={(event) => setScenario(event.target.value)}
          className="rounded-md border border-gray-300 bg-white px-2 py-1 text-sm"
        >
          {SCENARIOS.map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </label>
      {scenario !== 'NONE' && (
        <p className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          Đang tính thử. Không có gì được ghi vào hồ sơ của bạn.
        </p>
      )}

      {loading && <p className="text-sm text-gray-500">Đang tính...</p>}
      {!loading && result.error && (
        <p className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">{result.error}</p>
      )}

      {!loading && data && (
        <>
          <ol className="ml-2 space-y-4 border-l-2 border-blue-200 pl-5">
            {data.milestones.map((item) => (
              <li key={item.type} className="relative rounded-md border border-gray-300 bg-white p-4">
                <span className="absolute -left-[27px] top-5 h-3 w-3 rounded-full bg-blue-700" />
                <p className="text-sm font-semibold text-gray-900">
                  <span className="tabular-nums">{formatDate(item.date)}</span> · {item.title}
                  {item.overdue && <span className="ml-2 text-xs font-medium text-red-600">Đã đến hạn</span>}
                </p>
                {item.date !== item.baseDate && (
                  <p className="mt-1 text-xs font-medium text-amber-700">
                    Lùi so với dự kiến hiện tại ({formatDate(item.baseDate)})
                  </p>
                )}
                <details className="mt-1 text-xs text-gray-600">
                  <summary className="cursor-pointer text-blue-700">Vì sao là ngày này?</summary>
                  <p className="mt-1 leading-relaxed">{item.explanation}</p>
                </details>
              </li>
            ))}
          </ol>
          {data.missing.map((note) => (
            <p key={note} className="text-xs text-gray-600">{note}</p>
          ))}
        </>
      )}
      </div>
    </div>
  )
}
