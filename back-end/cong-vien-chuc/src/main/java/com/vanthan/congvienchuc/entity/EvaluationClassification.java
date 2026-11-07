package com.vanthan.congvienchuc.entity;

/**
 * Mức xếp loại chất lượng viên chức theo Nghị định số 90/2020/NĐ-CP.
 */
public enum EvaluationClassification {
    EXCELLENT,      // Hoàn thành xuất sắc nhiệm vụ (Tối đa 20%)
    GOOD,           // Hoàn thành tốt nhiệm vụ
    SATISFACTORY,   // Hoàn thành nhiệm vụ
    UNSATISFACTORY, // Không hoàn thành nhiệm vụ
    UNRATED         // Chưa đánh giá / Đang chờ xét
}
