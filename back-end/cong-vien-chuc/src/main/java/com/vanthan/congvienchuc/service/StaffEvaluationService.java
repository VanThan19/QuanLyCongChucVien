package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.BatchSaveEvaluationsRequest;
import com.vanthan.congvienchuc.dto.EvaluationSummaryDTO;
import com.vanthan.congvienchuc.dto.SaveStaffEvaluationRequest;
import com.vanthan.congvienchuc.dto.StaffEvaluationDTO;
import java.util.List;

public interface StaffEvaluationService {

    List<StaffEvaluationDTO> getUnitEvaluations(Integer year);

    EvaluationSummaryDTO getEvaluationSummary(Integer year);

    StaffEvaluationDTO saveSingleEvaluation(SaveStaffEvaluationRequest request);

    List<StaffEvaluationDTO> batchSaveEvaluations(BatchSaveEvaluationsRequest request);

    EvaluationSummaryDTO submitUnitEvaluations(Integer year);
}
