import { apiRequest } from '@/shared/api/http';

/**
 * Lấy danh sách đánh giá thi đua theo năm của đơn vị
 */
export async function fetchUnitEvaluations(year, token, signal) {
  const url = year ? `/api/unit-manager/evaluations?year=${year}` : '/api/unit-manager/evaluations';
  return await apiRequest(url, { token, signal });
}

/**
 * Lấy bảng tổng hợp và kiểm tra trần 20% xuất sắc
 */
export async function fetchEvaluationSummary(year, token, signal) {
  const url = year ? `/api/unit-manager/evaluations/summary?year=${year}` : '/api/unit-manager/evaluations/summary';
  return await apiRequest(url, { token, signal });
}

/**
 * Lưu đánh giá cho một cán bộ
 */
export async function saveSingleEvaluation(data, token, signal) {
  return await apiRequest('/api/unit-manager/evaluations/single', {
    method: 'POST',
    token,
    signal,
    body: data,
  });
}

/**
 * Lưu hàng loạt danh sách đánh giá
 */
export async function batchSaveEvaluations(data, token, signal) {
  return await apiRequest('/api/unit-manager/evaluations/batch', {
    method: 'POST',
    token,
    signal,
    body: data,
  });
}

/**
 * Gửi bảng đánh giá lên Phòng TCCB (kiểm tra hạn mức 20% xuất sắc)
 */
export async function submitUnitEvaluations(year, token, signal) {
  return await apiRequest(`/api/unit-manager/evaluations/submit?year=${year}`, {
    method: 'POST',
    token,
    signal,
  });
}

/**
 * Rút lại bảng đánh giá đang chờ Phòng TCCB duyệt về trạng thái Dự thảo
 */
export async function withdrawUnitEvaluations(year, token, signal) {
  return await apiRequest(`/api/unit-manager/evaluations/withdraw?year=${year}`, {
    method: 'POST',
    token,
    signal,
  });
}

/**
 * Xuất file Excel / CSV bảng tổng hợp kết quả đánh giá xếp loại
 */
export function exportEvaluationsToCsv(evaluations, summary, year) {
  if (!evaluations || evaluations.length === 0) {
    throw new Error('Không có dữ liệu đánh giá để xuất file.');
  }

  const BOM = '\uFEFF';
  const headers = [
    'STT',
    'Mã Cán Bộ',
    'Họ và Tên',
    'Giới Tính',
    'Chức Vụ Hiện Tại',
    'Ngạch',
    'Học Vị / Chuyên Môn',
    'Năm Đánh Giá',
    'Điểm Tiêu Chí Chung',
    'Điểm Kết Quả Nhiệm Vụ',
    'Kết Quả Xếp Loại',
    'Ghi Chú / Đề Xuất Khen Thưởng',
    'Trạng Thái',
    'Người Đánh Giá',
  ];

  const rows = evaluations.map((item, index) => [
    index + 1,
    `"${item.employeeCode || ''}"`,
    `"${item.fullName || ''}"`,
    `"${item.gender || ''}"`,
    `"${item.currentPosition || ''}"`,
    `"${item.civilServiceRank || ''}"`,
    `"${item.highestQualification || ''}"`,
    item.evaluationYear || year,
    item.generalScore ?? '',
    item.resultScore ?? '',
    `"${item.classificationLabel || 'Chưa đánh giá'}"`,
    `"${(item.note || '').replace(/"/g, '""')}"`,
    `"${item.statusLabel || ''}"`,
    `"${item.evaluatedByName || ''}"`,
  ]);

  const csvContent =
    BOM +
    `BẢNG TỔNG HỢP ĐÁNH GIÁ, XẾP LOẠI CÁN BỘ, CÔNG CHỨC, VIÊN CHỨC NĂM ${year}\n` +
    `Đơn vị: ${summary?.unitName || 'Khoa'}\n` +
    `Tổng số cán bộ: ${summary?.totalStaff || evaluations.length} | Xuất sắc: ${summary?.excellentCount || 0} (${summary?.excellentPercentage || 0}%) | Tốt: ${summary?.goodCount || 0} | Hoàn thành: ${summary?.satisfactoryCount || 0} | Không hoàn thành: ${summary?.unsatisfactoryCount || 0}\n\n` +
    [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute(
    'download',
    `Bang_Danh_Gia_Xep_Loai_${summary?.unitName ? summary.unitName.replace(/\s+/g, '_') : 'DonVi'}_${year}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
