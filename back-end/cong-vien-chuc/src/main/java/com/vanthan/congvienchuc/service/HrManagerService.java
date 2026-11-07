package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.AllUnitsEvaluationSummaryDTO;
import com.vanthan.congvienchuc.dto.HrDashboardStatsDTO;
import com.vanthan.congvienchuc.dto.TransferEmployeeRequest;

public interface HrManagerService {

    /**
     * Lấy các chỉ số KPI vĩ mô cấp trường và cơ cấu 10 đơn vị.
     */
    HrDashboardStatsDTO getDashboardStats();

    /**
     * Lấy bảng tổng hợp kết quả đánh giá thi đua (NĐ 90/2020) của tất cả 10 đơn vị cấp trường.
     */
    AllUnitsEvaluationSummaryDTO getAllUnitsEvaluationSummary(Integer year);

    /**
     * Trưởng phòng TCCB phê duyệt chính thức kết quả thi đua của một đơn vị.
     */
    void approveUnitEvaluation(Integer unitId, Integer year);

    /**
     * Phê duyệt đồng loạt tất cả các đơn vị đã nộp và hợp lệ theo trần 20%.
     */
    void approveAllUnitsEvaluation(Integer year);

    /**
     * Điều chuyển một cán bộ từ đơn vị hiện tại sang đơn vị tiếp nhận mới.
     */
    void transferEmployee(TransferEmployeeRequest request);

    /**
     * Danh sách cán bộ cận tuổi nghỉ hưu (còn <= 3 năm) toàn trường.
     */
    java.util.List<com.vanthan.congvienchuc.dto.RetiringSoonEmployeeDTO> getRetiringSoonEmployees();
}

