package com.vanthan.congvienchuc.entity;

/**
 * Trạng thái của hồ sơ đánh giá thi đua.
 */
public enum EvaluationStatus {
    DRAFT,      // Đang dự thảo tại đơn vị
    SUBMITTED,  // Đã gửi lên Phòng TCCB / Ban Giám hiệu
    APPROVED    // Cấp có thẩm quyền đã phê duyệt chính thức
}
