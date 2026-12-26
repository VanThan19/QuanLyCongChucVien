/**
 * Gọi API bóc tách văn bằng / chứng chỉ bằng AI
 * @param {File|null} file - Tệp ảnh hoặc PDF tải lên
 * @param {string|null} sampleType - Loại chứng chỉ mẫu demo: IELTS, MASTER, DOCTOR, POLITICAL_THEORY, MANAGEMENT
 * @param {string} token
 * @param {AbortSignal} signal
 */
export async function parseCertificateWithAi(file, sampleType, token, signal, ocrText) {
  const formData = new FormData();
  if (file) {
    formData.append('file', file);
  }
  if (sampleType) {
    formData.append('sampleType', sampleType);
  }
  if (ocrText) {
    formData.append('ocrText', ocrText);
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
    body: formData,
    signal,
  });

  if (!response.ok) {
    const text = await response.text();
    let msg = 'Không thể quét văn bằng bằng AI';
    try {
      const data = JSON.parse(text);
      msg = data.detail || data.message || data.title || data.error || msg;
    } catch {
      if (text) msg = text;
    }
    throw new Error(msg);
  }

  return await response.json();
}

