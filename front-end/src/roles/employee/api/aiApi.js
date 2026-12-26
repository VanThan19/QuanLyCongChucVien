import { ApiError } from '@/shared/auth/authApi';

/** Đọc văn bằng bằng AI: POST /api/ai/parse-certificate (ảnh hoặc PDF) */
export async function parseCertificateWithAi(file, token) {
  const formData = new FormData();
  formData.append('file', file);

  let response;
  try {
    response = await fetch('/api/ai/parse-certificate', {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
  } catch {
    throw new ApiError('Không thể kết nối máy chủ. Vui lòng thử lại.', 0);
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(data?.detail || data?.title || 'Không đọc được văn bằng.', response.status);
  }
  return data;
}
