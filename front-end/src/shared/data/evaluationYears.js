const FIRST_YEAR = 2024

export const currentYear = () => new Date().getFullYear()

/** Các năm chọn được, từ năm hiện tại lùi về năm đầu có dữ liệu. Sang năm mới danh sách tự thêm năm. */
export function evaluationYears() {
  const years = []
  for (let year = currentYear(); year >= FIRST_YEAR; year -= 1) years.push(year)
  return years
}
