/** Ô CSV: giữ dấu phẩy, dấu nháy và không để Excel chạy nội dung ô như công thức. */
export function csvCell(value) {
  const raw = String(value ?? '').replace(/\r?\n/g, ' ')
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw
  return `"${safe.replace(/"/g, '""')}"`
}

export function downloadCsv(fileName, headers, rows) {
  const lines = [headers, ...rows].map((row) => row.map(csvCell).join(','))
  const url = URL.createObjectURL(new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
