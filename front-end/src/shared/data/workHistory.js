export function sortWorkRecords(records) {
  return [...records].sort((left, right) => String(left.startMonth || '').localeCompare(String(right.startMonth || '')))
}

export function formatMonthYear(value) {
  if (!value) return ''
  const [year, month] = value.split('-')
  if (!year || !month) return value
  return `${month}/${year}`
}
