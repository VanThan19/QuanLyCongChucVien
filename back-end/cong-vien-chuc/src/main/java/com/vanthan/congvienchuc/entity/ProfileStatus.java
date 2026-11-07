package com.vanthan.congvienchuc.entity;

/**
 * Trạng thái hồ sơ, khớp CHECK constraint của bảng EmployeeProfiles.
 */
public enum ProfileStatus {
    DRAFT,
    PENDING,
    APPROVED,
    REJECTED,
    ACTIVE,
    INACTIVE
}
