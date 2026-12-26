package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.EvaluationClassification;
import com.vanthan.congvienchuc.entity.EvaluationStatus;
import com.vanthan.congvienchuc.entity.StaffEvaluation;
import com.vanthan.congvienchuc.entity.User;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.StaffEvaluationRepository;
import com.vanthan.congvienchuc.repository.UserRepository;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import com.vanthan.congvienchuc.service.UnitEvaluationSheet.Kind;
import com.vanthan.congvienchuc.service.UnitEvaluationSheet.Line;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** Dựng bảng đánh giá của đơn vị, dùng chung cho trưởng đơn vị và Phòng TCCB. */
@Component
@RequiredArgsConstructor
public class UnitEvaluationSheetLoader {

    private final EmployeeProfileRepository employeeProfileRepository;
    private final StaffEvaluationRepository staffEvaluationRepository;
    private final UserRepository userRepository;
    private final EmployeeAccess employeeAccess;
    private final EvaluationRules evaluationRules;

    UnitEvaluationSheet load(Integer unitId, Integer year) {
        List<EmployeeProfile> staff = employeeProfileRepository
                .findByUnitIdAndDeletedFalseOrderByEmployeeIdAsc(unitId);
        Set<Integer> staffIds = staff.stream().map(EmployeeProfile::getEmployeeId).collect(Collectors.toSet());

        Map<Integer, StaffEvaluation> rowByEmployee = staffIds.isEmpty()
                ? Map.of()
                : staffEvaluationRepository.findByEmployeeIdInAndEvaluationYear(staffIds, year).stream()
                        .collect(Collectors.toMap(StaffEvaluation::getEmployeeId, row -> row, (a, b) -> a));

        List<User> managers = userRepository.findActiveUnitManagers(unitId);
        Set<Integer> managerUserIds = managers.stream().map(User::getUserId).collect(Collectors.toSet());
        Set<Integer> leaderIds = managers.stream()
                .map(employeeAccess::employeeIdOf)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        List<Line> lines = new ArrayList<>();
        for (EmployeeProfile employee : staff) {
            StaffEvaluation row = rowByEmployee.get(employee.getEmployeeId());
            boolean fromOtherUnit = row != null && !Objects.equals(row.getUnitId(), unitId);
            boolean closed = isClosed(row);
            boolean leader = leaderIds.contains(employee.getEmployeeId());
            boolean selfRated = leader && row != null && !closed && managerUserIds.contains(row.getEvaluatedBy());
            lines.add(new Line(employee, row, fromOtherUnit && closed ? Kind.RATED_ELSEWHERE : Kind.OWN,
                    leader, selfRated, fromOtherUnit && !closed));
        }

        Map<Integer, StaffEvaluation> movedAway = staffEvaluationRepository
                .findByUnitIdAndEvaluationYearOrderByEvaluationIdAsc(unitId, year).stream()
                .filter(row -> !staffIds.contains(row.getEmployeeId()) && isClosed(row))
                .collect(Collectors.toMap(StaffEvaluation::getEmployeeId, row -> row, (a, b) -> a));
        if (!movedAway.isEmpty()) {
            employeeProfileRepository.findAllById(movedAway.keySet()).forEach(employee -> lines.add(new Line(
                    employee, movedAway.get(employee.getEmployeeId()), Kind.MOVED_AWAY, false, false, false)));
        }
        return new UnitEvaluationSheet(unitId, List.copyOf(lines), evaluationRules.scored(year));
    }

    private boolean isClosed(StaffEvaluation row) {
        return row != null
                && row.getStatus() == EvaluationStatus.APPROVED
                && row.getClassification() != null
                && row.getClassification() != EvaluationClassification.UNRATED;
    }
}
