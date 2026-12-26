// Thang 100 điểm của NĐ 233/2026 (viên chức) và NĐ 335/2025 (công chức). Máy chủ kiểm tra lại khi lưu.
export const SCORE_LIMITS = { generalScore: 30, resultScore: 70 }

const filled = (value) => value !== '' && value !== null && value !== undefined

export function totalScore(general, result) {
  return filled(general) && filled(result) ? Number(general) + Number(result) : null
}

export function levelOfScore(total) {
  if (total === null) return 'UNRATED'
  if (total >= 90) return 'EXCELLENT'
  if (total >= 70) return 'GOOD'
  if (total >= 50) return 'SATISFACTORY'
  return 'UNSATISFACTORY'
}

/** Ô nhập để trống hoặc số trong khoảng cho phép. */
export function clampScore(value, max) {
  if (value === '') return ''
  const number = Number(value)
  if (Number.isNaN(number)) return ''
  return String(Math.min(Math.max(number, 0), max))
}
