package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.request.BatchSaveEvaluationsRequest;
import com.vanthan.congvienchuc.dto.response.EvaluationSummaryDTO;
import com.vanthan.congvienchuc.dto.request.SaveStaffEvaluationRequest;
import com.vanthan.congvienchuc.dto.response.StaffEvaluationDTO;
import java.util.List;

public interface StaffEvaluationService {

    List<StaffEvaluationDTO> getUnitEvaluations(Integer year);

    EvaluationSummaryDTO getEvaluationSummary(Integer year);

    StaffEvaluationDTO saveSingleEvaluation(SaveStaffEvaluationRequest request);

    List<StaffEvaluationDTO> batchSaveEvaluations(BatchSaveEvaluationsRequest request);

    EvaluationSummaryDTO submitUnitEvaluations(Integer year);

    EvaluationSummaryDTO withdrawUnitEvaluations(Integer year);

    List<StaffEvaluationDTO> getUnitEvaluationsByUnit(Integer unitId, Integer year);

    /** Lý do chưa thể duyệt bảng đang chờ của đơn vị, rỗng nếu duyệt được. */
    List<String> findApprovalBlockers(Integer unitId, Integer year);

    EvaluationSummaryDTO getEvaluationSummaryByUnit(Integer unitId, Integer year);

    List<StaffEvaluationDTO> getEmployeeEvaluations(Integer employeeId);

    /** Phòng TCCB xếp loại trưởng đơn vị khi thẩm định bảng đánh giá của đơn vị đó. */
    void rateUnitLeader(SaveStaffEvaluationRequest request);
}
