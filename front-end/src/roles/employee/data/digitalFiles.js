export const fileCategories = ['Bằng cấp', 'Quyết định', 'Giấy tờ', 'Khác']

const allowedExtensions = ['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png', 'webp']

export function sortDigitalFiles(files) {
  return [...files].sort(
    (left, right) =>
      String(right.uploadedAt || '').localeCompare(String(left.uploadedAt || '')) ||
      String(left.name || '').localeCompare(String(right.name || ''), 'vi'),
  )
}

export function formatUploadDate(value) {
  if (!value) return ''
  const [year, month, day] = value.split('-')
  if (!year || !month || !day) return value
  return `${day}/${month}/${year}`
}

export function fileExtension(name) {
  const extension = name.split('.').pop()
  if (!extension || extension === name) return ''
  return extension.toUpperCase()
}

export function isAllowedFile(file) {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? ''
  return allowedExtensions.includes(extension)
}
