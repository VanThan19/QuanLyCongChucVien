/** Lương và quyết định khen thưởng, kỷ luật do Phòng TCCB ghi, mới nhất lên đầu. */
export function normalizeStaffRecordExtras(data) {
  const byDateDesc = (field) => (a, b) => String(b[field] ?? '').localeCompare(String(a[field] ?? ''))
  const list = (value) => (Array.isArray(value) ? [...value] : [])

  const salaryHistories = list(data?.salaryHistories).sort(byDateDesc('monthYear'))
  const decisions = list(data?.disciplineAndRewards).sort(byDateDesc('decisionDate'))
  const isReward = (item) => String(item.recordType).toUpperCase() === 'REWARD'
  return {
    salaryHistories,
    rewardDecisions: decisions.filter(isReward),
    disciplineDecisions: decisions.filter((item) => !isReward(item)),
  }
}

/** Phần tự khai và các quyết định, mỗi quyết định một dòng. */
export function decisionText(selfDeclared, decisions, formatDate) {
  const lines = (decisions ?? []).map((item) => {
    const decision = item.decisionNumber ? `QĐ ${item.decisionNumber}` : 'Chưa có số quyết định'
    const date = formatDate(item.decisionDate)
    return `${item.category || 'Quyết định'} (${decision}${date ? ` ngày ${date}` : ''})`
  })
  if (String(selfDeclared ?? '').trim()) lines.unshift(String(selfDeclared).trim())
  return lines.join('\n')
}

/** "3" hoặc "Bậc 3" đều in thành "Bậc 3". */
export function gradeLabel(grade) {
  const text = String(grade ?? '').trim()
  if (!text) return ''
  return /^\d+$/.test(text) ? `Bậc ${text}` : text
}
