package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.AllUnitsEvaluationSummaryDTO;
import com.vanthan.congvienchuc.dto.response.HrDashboardStatsDTO;
import com.vanthan.congvienchuc.dto.response.HrUnitEvaluationDetailDTO;
import com.vanthan.congvienchuc.dto.request.TransferEmployeeRequest;
import com.vanthan.congvienchuc.dto.response.RetiringSoonEmployeeDTO;
import com.vanthan.congvienchuc.dto.request.SeparateEmployeeRequest;
import com.vanthan.congvienchuc.dto.response.SeparatedEmployeeDTO;
import java.util.List;

public interface HrManagerService {

    /**
     * Lấy các chỉ số KPI vĩ mô cấp cơ quan và cơ cấu 10 đơn vị.
     */
    HrDashboardStatsDTO getDashboardStats();

    /** Ban Giám hiệu phê duyệt bảng đã được Phòng TCCB thẩm định. */
    void finalApproveUnit(Integer unitId, Integer year);

    String finalApproveAll(Integer year);

    void finalRejectUnit(Integer unitId, Integer year, String reason);

    /** Cho nghỉ hưu, thôi việc hoặc chuyển đi: hồ sơ rời danh sách, tài khoản bị khóa. */
    String separateEmployee(SeparateEmployeeRequest request);

    List<SeparatedEmployeeDTO> getSeparatedEmployees();

    /**
     * Lấy bảng tổng hợp kết quả đánh giá thi đua (NĐ 90/2020) của tất cả 10 đơn vị cấp cơ quan.
     */
    AllUnitsEvaluationSummaryDTO getAllUnitsEvaluationSummary(Integer year);

    /**
     * Trưởng phòng TCCB phê duyệt chính thức kết quả thi đua của một đơn vị.
     */
    void approveUnitEvaluation(Integer unitId, Integer year);

    /**
     * Phê duyệt đồng loạt tất cả các đơn vị đã nộp và hợp lệ theo trần 20%.
     */
    /** Trả về thông báo gồm số đơn vị đã duyệt và các đơn vị bị bỏ qua kèm lý do. */
    String approveAllUnitsEvaluation(Integer year);

    /**
     * Xem chi tiết danh sách đánh giá thi đua của 1 đơn vị (dành cho Phòng TCCB).
     */
    HrUnitEvaluationDetailDTO getUnitEvaluationDetail(Integer unitId, Integer year);

    /**
     * Phòng TCCB ghi chú / góp ý vào bảng đánh giá đơn vị đang chờ duyệt (SUBMITTED).
     */
    void addEvaluationNote(Integer unitId, Integer year, String note);

    /**
     * Phòng TCCB trả về bảng đánh giá cho đơn vị (REJECTED) kèm lý do và góp ý.
     */
    void rejectUnitEvaluation(Integer unitId, Integer year, String reason);

    /**
     * Điều chuyển một cán bộ từ đơn vị hiện tại sang đơn vị tiếp nhận mới.
     */
    /** Trả về thông báo kết quả cho người thực hiện. */
    String transferEmployee(TransferEmployeeRequest request);

    /**
     * Danh sách cán bộ cận tuổi nghỉ hưu (còn <= 3 năm) toàn cơ quan.
     */
    List<RetiringSoonEmployeeDTO> getRetiringSoonEmployees();
}

