export function sortPositionRecords(records) {
  return [...records].sort((left, right) => String(left.fromDate || '').localeCompare(String(right.fromDate || '')))
}

export function formatDate(value) {
  if (!value) return ''
  const [year, month, day] = value.split('-')
  if (!year || !month || !day) return value
  return `${day}/${month}/${year}`
}
