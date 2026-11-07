import { apiRequest } from '@/shared/api/http'
import { ApiError } from '@/shared/auth/authApi'

/**
 * Chuyển DTO trả về từ BE → object state của FE
 */
export function fromAttachmentDTO(dto) {
  return {
    id: dto.attachmentId,
    name: dto.originalFileName || dto.fileName || '',
    category: dto.category || 'Khác',
    uploadedAt: dto.uploadedAt ? dto.uploadedAt.slice(0, 10) : '',
    uploader: dto.uploaderName || 'Hệ thống',
    mime: dto.fileType || '',
    size: dto.fileSize || 0,
    fileUrl: dto.fileUrl || '',
    previewText: dto.description || '',
  }
}

/**
 * Lấy danh sách hồ sơ số hóa: GET /api/employees/{employeeId}/attachments
 */
export async function getDigitalFiles(employeeId, token, signal) {
  const data = await apiRequest(`/api/employees/${employeeId}/attachments`, {
    token,
    signal,
  })
  if (!Array.isArray(data)) {
    throw new ApiError('Dữ liệu hồ sơ số hóa không hợp lệ.', 200)
  }
  return data.map(fromAttachmentDTO)
}

/**
 * Tải lên tệp số hóa: POST /api/employees/{employeeId}/attachments (multipart/form-data)
 */
export async function uploadDigitalFile(employeeId, { category, file, description }, token, signal) {
  const formData = new FormData()
  formData.append('file', file)
  if (category) formData.append('category', category)
  if (description) formData.append('description', description)

  const headers = {}
  if (token) headers.Authorization = `Bearer ${token}`

  let response
  try {
    response = await fetch(`/api/employees/${employeeId}/attachments`, {
      method: 'POST',
      headers, // Không set Content-Type để browser tự sinh boundary
      body: formData,
      signal,
    })
  } catch (error) {
    if (error?.name === 'AbortError') throw error
    throw new ApiError('Không thể kết nối máy chủ để tải tệp lên.', 0)
  }

  const text = await response.text()
  let data = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = null
    }
  }

  if (!response.ok) {
    const message = data?.detail || data?.title || 'Tải tệp lên không thành công.'
    throw new ApiError(message, response.status)
  }

  if (!data?.attachmentId) {
    throw new ApiError('Phản hồi tải tệp lên không hợp lệ.', 200)
  }

  return fromAttachmentDTO(data)
}

/**
 * Tải tệp tin về máy: GET /api/attachments/{id}/download
 */
export async function downloadDigitalFile(id, fileName, token) {
  const headers = {}
  if (token) headers.Authorization = `Bearer ${token}`

  const response = await fetch(`/api/attachments/${id}/download`, { headers })
  if (!response.ok) {
    throw new ApiError('Không thể tải tệp tin về máy.', response.status)
  }

  const blob = await response.blob()
  const temporaryUrl = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = temporaryUrl
  anchor.download = fileName || 'download'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(temporaryUrl), 1000)
}

/**
 * Lấy Blob URL để xem trước trực tiếp: GET /api/attachments/{id}/view (hoặc download)
 */
export async function fetchFileBlob(id, token, signal) {
  const headers = {}
  if (token) headers.Authorization = `Bearer ${token}`

  let response = await fetch(`/api/attachments/${id}/view`, { headers, signal })
  if (!response.ok) {
    response = await fetch(`/api/attachments/${id}/download`, { headers, signal })
  }

  if (!response.ok) {
    throw new ApiError('Không thể lấy nội dung tệp tin để xem trước.', response.status)
  }

  const blob = await response.blob()
  return URL.createObjectURL(blob)
}

/**
 * Xóa tệp số hóa: DELETE /api/attachments/{id}
 */
export async function deleteDigitalFile(id, token, signal) {
  return apiRequest(`/api/attachments/${id}`, {
    method: 'DELETE',
    token,
    signal,
  })
}
