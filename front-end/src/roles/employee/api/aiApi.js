import { apiRequest } from '@/shared/api/http';

/**
 * Gọi API bóc tách văn bằng / chứng chỉ bằng AI
 * @param {File|null} file - Tệp ảnh hoặc PDF tải lên
 * @param {string|null} sampleType - Loại chứng chỉ mẫu demo: IELTS, MASTER, DOCTOR, POLITICAL_THEORY, MANAGEMENT
 * @param {string} token
 * @param {AbortSignal} signal
 */
export async function parseCertificateWithAi(file, sampleType, token, signal) {
  const formData = new FormData();
  if (file) {
    formData.append('file', file);
  }

  const url = sampleType
    ? `/api/ai/parse-certificate?sampleType=${encodeURIComponent(sampleType)}`
    : '/api/ai/parse-certificate';

  const headers = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: file ? formData : new FormData(),
    signal,
  });

  if (!response.ok) {
    const text = await response.text();
    let msg = 'Không thể quét văn bằng bằng AI';
    try {
      const data = JSON.parse(text);
      msg = data.detail || data.title || msg;
    } catch {}
    throw new Error(msg);
  }

  return await response.json();
}

