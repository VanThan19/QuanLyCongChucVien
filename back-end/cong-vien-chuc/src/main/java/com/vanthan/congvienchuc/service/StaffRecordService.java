package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.StaffRecordDTO;

public interface StaffRecordService {

    /**
     * Lấy toàn bộ hồ sơ lý lịch viên chức tổng hợp (Mẫu 2C-BNV/2008).
     *
     * @param employeeId mã cán bộ
     * @return hồ sơ tổng hợp
     */
    StaffRecordDTO getStaffRecord(Integer employeeId);
}
