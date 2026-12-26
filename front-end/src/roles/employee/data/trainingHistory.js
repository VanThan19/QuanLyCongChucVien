export const trainingForms = [
  'Chính quy',
  'Tại chức',
  'Chuyên tu',
  'Liên thông',
  'Tập trung',
  'Không tập trung',
  'Từ xa',
  'Bồi dưỡng',
]

export function sortTrainingRecords(records) {
  if (!Array.isArray(records)) return []
  return [...records].sort((a, b) => (a?.startMonth ?? '').localeCompare(b?.startMonth ?? ''))
}

export function formatMonthYear(value) {
  if (!value) return ''
  const [year, month] = value.split('-')
  if (!year || !month) return value
  return `${month}/${year}`
}
