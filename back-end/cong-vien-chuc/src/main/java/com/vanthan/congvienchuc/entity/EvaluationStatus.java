package com.vanthan.congvienchuc.entity;

/**
 * Trạng thái của hồ sơ đánh giá thi đua.
 */
public enum EvaluationStatus {
    DRAFT,      // Đang dự thảo tại đơn vị
    SUBMITTED,  // Đã gửi lên Phòng TCCB chờ duyệt
    REVIEWED,   // Phòng TCCB đã thẩm định, chờ Ban Giám hiệu phê duyệt
    REJECTED,   // Phòng TCCB hoặc Ban Giám hiệu trả về kèm lý do
    APPROVED    // Cấp có thẩm quyền đã phê duyệt chính thức (đóng băng)
}
