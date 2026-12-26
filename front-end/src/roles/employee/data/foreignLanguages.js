export const languageLevels = ['A', 'B', 'C', 'D', 'Bậc 1/6', 'Bậc 2/6', 'Bậc 3/6', 'Bậc 4/6', 'Bậc 5/6', 'Bậc 6/6']

export function sortLanguageRecords(records) {
  return [...records].sort((left, right) => {
    const byYear = String(left.year || '').localeCompare(String(right.year || ''))
    if (byYear !== 0) return byYear
    return String(left.language || '').localeCompare(String(right.language || ''), 'vi')
  })
}
