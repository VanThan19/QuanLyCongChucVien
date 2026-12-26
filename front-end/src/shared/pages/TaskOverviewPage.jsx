import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { useAuth } from '@/shared/auth/useAuth'
import EnterpriseHeader from '@/shared/components/EnterpriseHeader'
import { fetchReminders } from '@/shared/api/reminderApi'
import { currentYear } from '@/shared/data/evaluationYears'
import { fetchEmployees, fetchHrAllUnitsEvaluations, fetchProfileRequests } from '@/roles/hr-manager/api/hrManagerApi'
import { fetchUnitRequests } from '@/roles/unit-manager/api/unitEmployeeApi'

const pendingProfiles = (token, signal) =>
  fetchEmployees({ profileStatus: 'PENDING', size: 1 }, token, signal).then(
    (page) => page.page?.totalElements ?? page.totalElements ?? 0,
  )
const pendingRequests = (token, signal) =>
  fetchProfileRequests({ status: 'PENDING' }, token, signal).then((list) => list?.length ?? 0)
const unitsWaiting = (forBoard) => (token, signal) =>
  fetchHrAllUnitsEvaluations(currentYear(), token, signal).then(
    (summary) =>
      (summary?.unitItems || []).filter(
        (unit) => unit.status === 'SUBMITTED' && Boolean(unit.awaitingBoard) === forBoard,
      ).length,
  )

// Việc phải duyệt của từng vai trò: [mã, tên việc, nơi xử lý, cách đếm]
const APPROVALS = {
  '/hr-officer': [
    ['profiles', 'Hồ sơ 2C chờ thẩm tra', '?status=PENDING#directory', () => pendingProfiles],
    ['requests', 'Đề nghị bổ sung lý lịch chờ duyệt', '#verification', () => pendingRequests],
  ],
  '/hr-manager': [
    ['profiles', 'Hồ sơ 2C chờ thẩm tra', '/nghiep-vu?status=PENDING#directory', () => pendingProfiles],
    ['requests', 'Đề nghị bổ sung lý lịch chờ duyệt', '#requests', () => pendingRequests],
    ['units', 'Đơn vị chờ thẩm định đánh giá, xếp loại', '#evaluations', () => unitsWaiting(false)],
  ],
  '/board': [['units', 'Đơn vị chờ phê duyệt đánh giá, xếp loại', '#evaluations', () => unitsWaiting(true)]],
  '/unit-manager': [
    [
      'requests',
      'Đề nghị bổ sung lý lịch của đơn vị',
      '#requests',
      (user) => (token, signal) =>
        fetchUnitRequests({ unitId: user.unitId, status: 'PENDING' }, token, signal).then((list) => list.length),
    ],
  ],
}

const REMINDERS = [
  ['PAY_RISE', 'Đến hạn nâng lương'],
  ['CONTRACT', 'Hợp đồng sắp hoặc đã hết hạn'],
  ['RETIREMENT', 'Sắp nghỉ hưu'],
  ['APPOINTMENT', 'Chức vụ hết nhiệm kỳ'],
]

function TaskList({ title, tasks }) {
  return (
    <section>
      <h2 className="mb-2 text-sm font-semibold text-gray-700">{title}</h2>
      <ul className="divide-y divide-gray-200 rounded-md border border-gray-300 bg-white">
        {tasks.map(({ key, label, to, count }) => (
          <li key={key}>
            <Link to={to} className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50">
              <span className={`w-14 text-right text-xl font-semibold tabular-nums ${count > 0 ? 'text-blue-800' : 'text-gray-400'}`}>
                {count ?? '…'}
              </span>
              <span className={`flex-1 text-sm ${count === 0 ? 'text-gray-500' : 'text-gray-900'}`}>{label}</span>
              <ChevronRight className="h-4 w-4 text-gray-400" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function TaskOverviewPage({ base }) {
  const { token, user } = useAuth()
  const [counts, setCounts] = useState({})

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const save = (values) => !signal.aborted && setCounts((current) => ({ ...current, ...values }))

    APPROVALS[base].forEach(([key, , , loader]) => {
      loader(user)(token, signal)
        .then((count) => save({ [key]: count }))
        .catch(() => save({ [key]: '—' }))
    })

    fetchReminders(token, signal)
      .then((items) =>
        save(Object.fromEntries(REMINDERS.map(([type]) => [type, (items || []).filter((i) => i.type === type).length]))),
      )
      .catch(() => save(Object.fromEntries(REMINDERS.map(([type]) => [type, '—']))))

    return () => controller.abort()
  }, [base, token, user])

  const approvals = APPROVALS[base].map(([key, label, target]) => ({
    key,
    label,
    to: `${base}${target}`,
    count: counts[key],
  }))
  // Hạn bổ nhiệm chỉ tính cho người xem được toàn cơ quan
  const reminders = REMINDERS.filter(([type]) => base !== '/unit-manager' || type !== 'APPOINTMENT').map(
    ([type, label]) => ({ key: type, label, to: `${base}/nhac-viec?type=${type}`, count: counts[type] }),
  )

  return (
    <div>
      <EnterpriseHeader title="Việc cần xử lý" />
      <div className="mx-auto max-w-4xl space-y-5 p-4">
        <TaskList title="Chờ duyệt" tasks={approvals} />
        <TaskList title="Đến hạn" tasks={reminders} />
      </div>
    </div>
  )
}
