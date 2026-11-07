package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.BatchSaveEvaluationsRequest;
import com.vanthan.congvienchuc.dto.EvaluationSummaryDTO;
import com.vanthan.congvienchuc.dto.SaveStaffEvaluationRequest;
import com.vanthan.congvienchuc.dto.StaffEvaluationDTO;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.EvaluationClassification;
import com.vanthan.congvienchuc.entity.EvaluationStatus;
import com.vanthan.congvienchuc.entity.StaffEvaluation;
import com.vanthan.congvienchuc.entity.Unit;
import com.vanthan.congvienchuc.entity.User;
import com.vanthan.congvienchuc.exception.ForbiddenException;
import com.vanthan.congvienchuc.exception.ResourceNotFoundException;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.StaffEvaluationRepository;
import com.vanthan.congvienchuc.repository.UnitRepository;
import com.vanthan.congvienchuc.repository.UserRepository;
import com.vanthan.congvienchuc.security.CustomUserDetails;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class StaffEvaluationServiceImpl implements StaffEvaluationService {

    private final StaffEvaluationRepository staffEvaluationRepository;
    private final EmployeeProfileRepository employeeProfileRepository;
    private final UnitRepository unitRepository;
    private final UserRepository userRepository;
    private final EmployeeAccess employeeAccess;

    private Integer resolveCurrentUnitId(CustomUserDetails currentUser) {
        if (currentUser.getRoleCodes().contains("UNIT_MANAGER")) {
            Integer unitId = currentUser.getUser().getUnitId();
            if (unitId == null) {
                throw new ForbiddenException("Tài khoản chưa được gán đơn vị công tác phụ trách");
            }
            return unitId;
        }
        if (currentUser.getRoleCodes().contains("ADMIN") || currentUser.getRoleCodes().contains("HR_MANAGER")) {
            Integer unitId = currentUser.getUser().getUnitId();
            return unitId != null ? unitId : 1;
        }
        throw new ForbiddenException("Bạn không có quyền quản lý đánh giá thi đua");
    }

    private String getClassificationLabel(EvaluationClassification classification) {
        if (classification == null) return "Chưa đánh giá";
        return switch (classification) {
            case EXCELLENT -> "Hoàn thành xuất sắc nhiệm vụ";
            case GOOD -> "Hoàn thành tốt nhiệm vụ";
            case SATISFACTORY -> "Hoàn thành nhiệm vụ";
            case UNSATISFACTORY -> "Không hoàn thành nhiệm vụ";
            case UNRATED -> "Chưa đánh giá";
        };
    }

    private String getStatusLabel(EvaluationStatus status) {
        if (status == null) return "Dự thảo";
        return switch (status) {
            case DRAFT -> "Dự thảo (Đang xét)";
            case SUBMITTED -> "Đã gửi Phòng TCCB";
            case APPROVED -> "Đã phê duyệt chính thức";
        };
    }

    @Override
    @Transactional(readOnly = true)
    public List<StaffEvaluationDTO> getUnitEvaluations(Integer year) {
        CustomUserDetails currentUser = employeeAccess.requireUser();
        Integer unitId = resolveCurrentUnitId(currentUser);
        int evalYear = (year != null && year > 1900) ? year : LocalDateTime.now().getYear();

        Unit unit = unitRepository.findById(unitId).orElse(null);
        String unitName = unit != null ? unit.getUnitName() : "Đơn vị #" + unitId;

        List<EmployeeProfile> employees = employeeProfileRepository
                .findByUnitIdAndDeletedFalseOrderByEmployeeIdAsc(unitId);

        List<StaffEvaluation> existingEvaluations = staffEvaluationRepository
                .findByUnitIdAndEvaluationYearOrderByEvaluationIdAsc(unitId, evalYear);

        Map<Integer, StaffEvaluation> evalMap = existingEvaluations.stream()
                .collect(Collectors.toMap(StaffEvaluation::getEmployeeId, e -> e, (e1, e2) -> e1));

        Map<Integer, String> userNames = existingEvaluations.stream()
                .map(StaffEvaluation::getEvaluatedBy)
                .filter(Objects::nonNull)
                .distinct()
                .collect(Collectors.toMap(
                        id -> id,
                        id -> userRepository.findById(id).map(User::getFullName).orElse("Người đánh giá #" + id),
                        (u1, u2) -> u1
                ));

        List<StaffEvaluationDTO> result = new ArrayList<>();
        for (EmployeeProfile emp : employees) {
            StaffEvaluation eval = evalMap.get(emp.getEmployeeId());
            if (eval != null) {
                result.add(StaffEvaluationDTO.builder()
                        .evaluationId(eval.getEvaluationId())
                        .employeeId(emp.getEmployeeId())
                        .employeeCode(emp.getEmployeeCode())
                        .fullName(emp.getBirthName())
                        .gender(emp.getGender())
                        .currentPosition(emp.getCurrentPosition())
                        .civilServiceRank(emp.getCivilServiceRank())
                        .highestQualification(emp.getHighestQualification())
                        .unitId(unitId)
                        .unitName(unitName)
                        .evaluationYear(evalYear)
                        .classification(eval.getClassification())
                        .classificationLabel(getClassificationLabel(eval.getClassification()))
                        .note(eval.getNote())
                        .status(eval.getStatus())
                        .statusLabel(getStatusLabel(eval.getStatus()))
                        .evaluatedBy(eval.getEvaluatedBy())
                        .evaluatedByName(eval.getEvaluatedBy() != null ? userNames.get(eval.getEvaluatedBy()) : null)
                        .evaluatedAt(eval.getEvaluatedAt())
                        .build());
            } else {
                result.add(StaffEvaluationDTO.builder()
                        .evaluationId(null)
                        .employeeId(emp.getEmployeeId())
                        .employeeCode(emp.getEmployeeCode())
                        .fullName(emp.getBirthName())
                        .gender(emp.getGender())
                        .currentPosition(emp.getCurrentPosition())
                        .civilServiceRank(emp.getCivilServiceRank())
                        .highestQualification(emp.getHighestQualification())
                        .unitId(unitId)
                        .unitName(unitName)
                        .evaluationYear(evalYear)
                        .classification(EvaluationClassification.UNRATED)
                        .classificationLabel(getClassificationLabel(EvaluationClassification.UNRATED))
                        .note(null)
                        .status(EvaluationStatus.DRAFT)
                        .statusLabel(getStatusLabel(EvaluationStatus.DRAFT))
                        .evaluatedBy(null)
                        .evaluatedByName(null)
                        .evaluatedAt(null)
                        .build());
            }
        }

        return result;
    }

    @Override
    @Transactional(readOnly = true)
    public EvaluationSummaryDTO getEvaluationSummary(Integer year) {
        List<StaffEvaluationDTO> list = getUnitEvaluations(year);
        CustomUserDetails currentUser = employeeAccess.requireUser();
        Integer unitId = resolveCurrentUnitId(currentUser);
        Unit unit = unitRepository.findById(unitId).orElse(null);
        String unitName = unit != null ? unit.getUnitName() : "Đơn vị #" + unitId;

        int totalStaff = list.size();
        int excellent = 0;
        int good = 0;
        int satisfactory = 0;
        int unsatisfactory = 0;
        int unrated = 0;
        EvaluationStatus currentStatus = EvaluationStatus.DRAFT;

        for (StaffEvaluationDTO item : list) {
            if (item.getStatus() == EvaluationStatus.SUBMITTED) {
                currentStatus = EvaluationStatus.SUBMITTED;
            } else if (item.getStatus() == EvaluationStatus.APPROVED) {
                currentStatus = EvaluationStatus.APPROVED;
            }
            if (item.getClassification() == null || item.getClassification() == EvaluationClassification.UNRATED) {
                unrated++;
            } else {
                switch (item.getClassification()) {
                    case EXCELLENT -> excellent++;
                    case GOOD -> good++;
                    case SATISFACTORY -> satisfactory++;
                    case UNSATISFACTORY -> unsatisfactory++;
                    default -> unrated++;
                }
            }
        }

        int ratedStaff = totalStaff - unrated;
        // Theo Nghị định 90/2020/NĐ-CP, tỷ lệ hoàn thành xuất sắc không vượt quá 20%
        // số viên chức được xếp loại hoàn thành tốt nhiệm vụ trở lên (hoặc tổng số đánh giá)
        int maxExcellentAllowed = (int) Math.floor(totalStaff * 0.20);
        double excellentPercentage = totalStaff > 0 ? (excellent * 100.0 / totalStaff) : 0.0;
        boolean isExceeding = excellent > maxExcellentAllowed;

        return EvaluationSummaryDTO.builder()
                .evaluationYear((year != null && year > 1900) ? year : LocalDateTime.now().getYear())
                .unitId(unitId)
                .unitName(unitName)
                .totalStaff(totalStaff)
                .ratedStaff(ratedStaff)
                .excellentCount(excellent)
                .goodCount(good)
                .satisfactoryCount(satisfactory)
                .unsatisfactoryCount(unsatisfactory)
                .unratedCount(unrated)
                .excellentPercentage(Math.round(excellentPercentage * 10.0) / 10.0)
                .maxExcellentAllowed(maxExcellentAllowed)
                .isExceedingLimit(isExceeding)
                .status(currentStatus)
                .statusLabel(getStatusLabel(currentStatus))
                .build();
    }

    @Override
    @Transactional
    public StaffEvaluationDTO saveSingleEvaluation(SaveStaffEvaluationRequest request) {
        CustomUserDetails currentUser = employeeAccess.requireUser();
        Integer unitId = resolveCurrentUnitId(currentUser);

        EmployeeProfile emp = employeeProfileRepository.findById(request.getEmployeeId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thông tin cán bộ"));

        if (!Objects.equals(emp.getUnitId(), unitId)) {
            throw new ForbiddenException("Chỉ được đánh giá cán bộ trực thuộc đơn vị mình");
        }

        StaffEvaluation eval = staffEvaluationRepository
                .findByEmployeeIdAndEvaluationYear(request.getEmployeeId(), request.getEvaluationYear())
                .orElseGet(() -> StaffEvaluation.builder()
                        .employeeId(request.getEmployeeId())
                        .unitId(unitId)
                        .evaluationYear(request.getEvaluationYear())
                        .status(EvaluationStatus.DRAFT)
                        .build());

        eval.setClassification(request.getClassification());
        eval.setNote(request.getNote());
        eval.setEvaluatedBy(currentUser.getUser().getUserId());
        eval.setEvaluatedAt(LocalDateTime.now());

        StaffEvaluation saved = staffEvaluationRepository.save(eval);

        Unit unit = unitRepository.findById(unitId).orElse(null);
        return StaffEvaluationDTO.builder()
                .evaluationId(saved.getEvaluationId())
                .employeeId(emp.getEmployeeId())
                .employeeCode(emp.getEmployeeCode())
                .fullName(emp.getBirthName())
                .gender(emp.getGender())
                .currentPosition(emp.getCurrentPosition())
                .civilServiceRank(emp.getCivilServiceRank())
                .highestQualification(emp.getHighestQualification())
                .unitId(unitId)
                .unitName(unit != null ? unit.getUnitName() : "")
                .evaluationYear(saved.getEvaluationYear())
                .classification(saved.getClassification())
                .classificationLabel(getClassificationLabel(saved.getClassification()))
                .note(saved.getNote())
                .status(saved.getStatus())
                .statusLabel(getStatusLabel(saved.getStatus()))
                .evaluatedBy(currentUser.getUser().getUserId())
                .evaluatedByName(currentUser.getUser().getFullName())
                .evaluatedAt(saved.getEvaluatedAt())
                .build();
    }

    @Override
    @Transactional
    public List<StaffEvaluationDTO> batchSaveEvaluations(BatchSaveEvaluationsRequest request) {
        CustomUserDetails currentUser = employeeAccess.requireUser();
        Integer unitId = resolveCurrentUnitId(currentUser);
        Integer year = request.getEvaluationYear();
        EvaluationStatus newStatus = request.getStatus() != null ? request.getStatus() : EvaluationStatus.DRAFT;

        for (SaveStaffEvaluationRequest item : request.getItems()) {
            EmployeeProfile emp = employeeProfileRepository.findById(item.getEmployeeId()).orElse(null);
            if (emp == null || !Objects.equals(emp.getUnitId(), unitId)) {
                continue;
            }

            StaffEvaluation eval = staffEvaluationRepository
                    .findByEmployeeIdAndEvaluationYear(item.getEmployeeId(), year)
                    .orElseGet(() -> StaffEvaluation.builder()
                            .employeeId(item.getEmployeeId())
                            .unitId(unitId)
                            .evaluationYear(year)
                            .build());

            eval.setClassification(item.getClassification());
            eval.setNote(item.getNote());
            eval.setStatus(newStatus);
            eval.setEvaluatedBy(currentUser.getUser().getUserId());
            eval.setEvaluatedAt(LocalDateTime.now());
            staffEvaluationRepository.save(eval);
        }

        return getUnitEvaluations(year);
    }

    @Override
    @Transactional
    public EvaluationSummaryDTO submitUnitEvaluations(Integer year) {
        EvaluationSummaryDTO summary = getEvaluationSummary(year);
        if (summary.isExceedingLimit()) {
            throw new IllegalArgumentException(
                    "Tỷ lệ Hoàn thành xuất sắc nhiệm vụ đang là " + summary.getExcellentCount() + "/" + summary.getTotalStaff()
                    + " (" + summary.getExcellentPercentage() + "%), vượt quá mức trần 20% (" + summary.getMaxExcellentAllowed()
                    + " người) theo quy định tại Nghị định 90/2020/NĐ-CP. Vui lòng điều chỉnh lại trước khi gửi!");
        }

        CustomUserDetails currentUser = employeeAccess.requireUser();
        Integer unitId = resolveCurrentUnitId(currentUser);

        List<StaffEvaluation> list = staffEvaluationRepository
                .findByUnitIdAndEvaluationYearOrderByEvaluationIdAsc(unitId, year);

        for (StaffEvaluation eval : list) {
            eval.setStatus(EvaluationStatus.SUBMITTED);
            eval.setUpdatedAt(LocalDateTime.now());
        }
        staffEvaluationRepository.saveAll(list);

        return getEvaluationSummary(year);
    }
}
