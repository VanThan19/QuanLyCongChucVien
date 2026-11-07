package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.AllUnitsEvaluationSummaryDTO;
import com.vanthan.congvienchuc.dto.AllUnitsEvaluationSummaryDTO.UnitEvaluationStatusItem;
import com.vanthan.congvienchuc.dto.HrDashboardStatsDTO;
import com.vanthan.congvienchuc.dto.TransferEmployeeRequest;
import com.vanthan.congvienchuc.dto.UnitHrOverviewDTO;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.EvaluationClassification;
import com.vanthan.congvienchuc.entity.EvaluationStatus;
import com.vanthan.congvienchuc.entity.RequestStatus;
import com.vanthan.congvienchuc.entity.StaffEvaluation;
import com.vanthan.congvienchuc.entity.Unit;
import com.vanthan.congvienchuc.entity.User;
import com.vanthan.congvienchuc.entity.WorkHistory;
import com.vanthan.congvienchuc.exception.ResourceNotFoundException;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.ProfileUpdateRequestRepository;
import com.vanthan.congvienchuc.repository.StaffEvaluationRepository;
import com.vanthan.congvienchuc.repository.UnitRepository;
import com.vanthan.congvienchuc.repository.UserRepository;
import com.vanthan.congvienchuc.repository.WorkHistoryRepository;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class HrManagerServiceImpl implements HrManagerService {

    private final EmployeeProfileRepository employeeProfileRepository;
    private final UnitRepository unitRepository;
    private final UserRepository userRepository;
    private final StaffEvaluationRepository staffEvaluationRepository;
    private final ProfileUpdateRequestRepository profileUpdateRequestRepository;
    private final WorkHistoryRepository workHistoryRepository;

    @Override
    @Transactional(readOnly = true)
    public HrDashboardStatsDTO getDashboardStats() {
        List<Unit> units = unitRepository.findAll();
        List<User> users = userRepository.findAll();

        Map<Integer, User> unitLeaders = users.stream()
                .filter(u -> u.getUnitId() != null && u.getRoles().stream().anyMatch(r -> "UNIT_MANAGER".equals(r.getRoleCode())))
                .collect(Collectors.toMap(User::getUnitId, u -> u, (u1, u2) -> u1));

        int totalEmployees = 0;
        int totalDoctors = 0;
        int totalMasters = 0;
        int totalBachelors = 0;
        int totalPartyMembers = 0;
        int totalRetiringSoon = 0;
        int currentYear = LocalDate.now().getYear();

        List<UnitHrOverviewDTO> unitOverviews = new ArrayList<>();

        for (Unit unit : units) {
            List<EmployeeProfile> staff = employeeProfileRepository
                    .findByUnitIdAndDeletedFalseOrderByEmployeeIdAsc(unit.getUnitId());

            int unitStaff = staff.size();
            int unitDoctors = 0;
            int unitMasters = 0;
            int unitBachelors = 0;
            int unitParty = 0;
            int unitRetiring = 0;

            for (EmployeeProfile emp : staff) {
                String edu = (emp.getHighestQualification() != null ? emp.getHighestQualification() : "").toLowerCase();
                String pos = (emp.getCurrentPosition() != null ? emp.getCurrentPosition() : "").toLowerCase();

                if (edu.contains("tiến sĩ") || edu.contains("ts") || pos.contains("tiến sĩ") || pos.contains("phó giáo sư") || pos.contains("giáo sư")) {
                    unitDoctors++;
                } else if (edu.contains("thạc sĩ") || edu.contains("th.s") || pos.contains("thạc sĩ")) {
                    unitMasters++;
                } else {
                    unitBachelors++;
                }

                if (emp.getPartyJoinDate() != null) {
                    unitParty++;
                }

                if (emp.getDateOfBirth() != null) {
                    int birthYear = emp.getDateOfBirth().getYear();
                    boolean isMale = !"nữ".equalsIgnoreCase(emp.getGender());
                    int retirementAge = isMale ? 62 : 60;
                    int yearsLeft = (birthYear + retirementAge) - currentYear;
                    if (yearsLeft <= 3 && yearsLeft >= 0) {
                        unitRetiring++;
                    }
                }
            }

            totalEmployees += unitStaff;
            totalDoctors += unitDoctors;
            totalMasters += unitMasters;
            totalBachelors += unitBachelors;
            totalPartyMembers += unitParty;
            totalRetiringSoon += unitRetiring;

            User leader = unitLeaders.get(unit.getUnitId());
            double docPct = unitStaff > 0 ? Math.round((unitDoctors * 100.0 / unitStaff) * 10.0) / 10.0 : 0.0;
            double masPct = unitStaff > 0 ? Math.round((unitMasters * 100.0 / unitStaff) * 10.0) / 10.0 : 0.0;
            double partyPct = unitStaff > 0 ? Math.round((unitParty * 100.0 / unitStaff) * 10.0) / 10.0 : 0.0;

            unitOverviews.add(UnitHrOverviewDTO.builder()
                    .unitId(unit.getUnitId())
                    .unitName(unit.getUnitName())
                    .unitCode("DV" + String.format("%02d", unit.getUnitId()))
                    .leaderName(leader != null ? leader.getFullName() : "Chưa chỉ định")
                    .leaderEmail(leader != null ? leader.getEmail() : "")
                    .totalStaff(unitStaff)
                    .doctorCount(unitDoctors)
                    .doctorPercentage(docPct)
                    .masterCount(unitMasters)
                    .masterPercentage(masPct)
                    .bachelorCount(unitBachelors)
                    .partyMemberCount(unitParty)
                    .partyMemberPercentage(partyPct)
                    .retiringSoonCount(unitRetiring)
                    .build());
        }

        int pendingRequests = profileUpdateRequestRepository
                .findByRequestStatusOrderByRequestIdDesc(RequestStatus.PENDING).size();

        double totalDocPct = totalEmployees > 0 ? Math.round((totalDoctors * 100.0 / totalEmployees) * 10.0) / 10.0 : 0.0;
        double totalMasPct = totalEmployees > 0 ? Math.round((totalMasters * 100.0 / totalEmployees) * 10.0) / 10.0 : 0.0;
        double totalPartyPct = totalEmployees > 0 ? Math.round((totalPartyMembers * 100.0 / totalEmployees) * 10.0) / 10.0 : 0.0;

        return HrDashboardStatsDTO.builder()
                .totalEmployees(totalEmployees)
                .totalUnits(units.size())
                .totalDoctors(totalDoctors)
                .doctorPercentage(totalDocPct)
                .totalMasters(totalMasters)
                .masterPercentage(totalMasPct)
                .totalBachelors(totalBachelors)
                .totalPartyMembers(totalPartyMembers)
                .partyMemberPercentage(totalPartyPct)
                .totalRetiringSoon(totalRetiringSoon)
                .pendingProfileRequests(pendingRequests)
                .pendingEvaluations(0)
                .unitOverviews(unitOverviews)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public AllUnitsEvaluationSummaryDTO getAllUnitsEvaluationSummary(Integer year) {
        int evalYear = (year != null && year > 1900) ? year : LocalDate.now().getYear();
        List<Unit> units = unitRepository.findAll();
        List<User> users = userRepository.findAll();

        Map<Integer, User> unitLeaders = users.stream()
                .filter(u -> u.getUnitId() != null && u.getRoles().stream().anyMatch(r -> "UNIT_MANAGER".equals(r.getRoleCode())))
                .collect(Collectors.toMap(User::getUnitId, u -> u, (u1, u2) -> u1));

        int submittedCount = 0;
        int approvedCount = 0;
        int draftCount = 0;
        int exceedingCount = 0;
        int totalStaffSchool = 0;
        int totalExcellentSchool = 0;

        List<UnitEvaluationStatusItem> items = new ArrayList<>();

        for (Unit unit : units) {
            List<EmployeeProfile> staff = employeeProfileRepository
                    .findByUnitIdAndDeletedFalseOrderByEmployeeIdAsc(unit.getUnitId());
            int staffCount = staff.size();
            totalStaffSchool += staffCount;

            List<StaffEvaluation> evals = staffEvaluationRepository
                    .findByUnitIdAndEvaluationYearOrderByEvaluationIdAsc(unit.getUnitId(), evalYear);

            int excellent = 0;
            int good = 0;
            int satisfactory = 0;
            int unsatisfactory = 0;
            int unrated = 0;
            EvaluationStatus status = EvaluationStatus.DRAFT;

            for (StaffEvaluation ev : evals) {
                if (ev.getStatus() == EvaluationStatus.APPROVED) {
                    status = EvaluationStatus.APPROVED;
                } else if (ev.getStatus() == EvaluationStatus.SUBMITTED && status != EvaluationStatus.APPROVED) {
                    status = EvaluationStatus.SUBMITTED;
                }

                if (ev.getClassification() == null || ev.getClassification() == EvaluationClassification.UNRATED) {
                    unrated++;
                } else {
                    switch (ev.getClassification()) {
                        case EXCELLENT -> excellent++;
                        case GOOD -> good++;
                        case SATISFACTORY -> satisfactory++;
                        case UNSATISFACTORY -> unsatisfactory++;
                        default -> unrated++;
                    }
                }
            }

            // Nếu đơn vị chưa có record nào thì unrated = staffCount
            if (evals.isEmpty()) {
                unrated = staffCount;
            }

            int maxExcellent = (int) Math.floor(staffCount * 0.20);
            double excPct = staffCount > 0 ? Math.round((excellent * 100.0 / staffCount) * 10.0) / 10.0 : 0.0;
            boolean isExceeding = excellent > maxExcellent;

            if (isExceeding) exceedingCount++;
            if (status == EvaluationStatus.APPROVED) approvedCount++;
            else if (status == EvaluationStatus.SUBMITTED) submittedCount++;
            else draftCount++;

            totalExcellentSchool += excellent;

            User leader = unitLeaders.get(unit.getUnitId());
            String statusLabel = switch (status) {
                case APPROVED -> "Đã duyệt Cấp Trường";
                case SUBMITTED -> "Đã nộp chờ duyệt";
                case DRAFT -> "Đang dự thảo";
            };

            items.add(UnitEvaluationStatusItem.builder()
                    .unitId(unit.getUnitId())
                    .unitName(unit.getUnitName())
                    .leaderName(leader != null ? leader.getFullName() : "Trưởng đơn vị")
                    .totalStaff(staffCount)
                    .excellentCount(excellent)
                    .excellentPercentage(excPct)
                    .goodCount(good)
                    .satisfactoryCount(satisfactory)
                    .unsatisfactoryCount(unsatisfactory)
                    .unratedCount(unrated)
                    .maxExcellentAllowed(maxExcellent)
                    .isExceedingLimit(isExceeding)
                    .status(status)
                    .statusLabel(statusLabel)
                    .build());
        }

        double schoolExcPct = totalStaffSchool > 0 ? Math.round((totalExcellentSchool * 100.0 / totalStaffSchool) * 10.0) / 10.0 : 0.0;

        return AllUnitsEvaluationSummaryDTO.builder()
                .evaluationYear(evalYear)
                .totalUnits(units.size())
                .submittedCount(submittedCount)
                .approvedCount(approvedCount)
                .draftCount(draftCount)
                .exceedingLimitCount(exceedingCount)
                .totalSchoolStaff(totalStaffSchool)
                .totalSchoolExcellent(totalExcellentSchool)
                .schoolExcellentPercentage(schoolExcPct)
                .unitItems(items)
                .build();
    }

    @Override
    @Transactional
    public void approveUnitEvaluation(Integer unitId, Integer year) {
        int evalYear = (year != null && year > 1900) ? year : LocalDate.now().getYear();
        List<StaffEvaluation> evals = staffEvaluationRepository
                .findByUnitIdAndEvaluationYearOrderByEvaluationIdAsc(unitId, evalYear);

        if (evals.isEmpty()) {
            throw new ResourceNotFoundException("Đơn vị này chưa có dữ liệu đánh giá năm " + evalYear);
        }

        int totalStaff = evals.size();
        long excellent = evals.stream().filter(e -> e.getClassification() == EvaluationClassification.EXCELLENT).count();
        int maxAllowed = (int) Math.floor(totalStaff * 0.20);
        if (excellent > maxAllowed) {
            throw new IllegalArgumentException(
                    "Đơn vị vi phạm Nghị định 90/2020/NĐ-CP: Có " + excellent + "/" + totalStaff
                    + " cán bộ xuất sắc, vượt trần 20% (" + maxAllowed + " người). Không thể phê duyệt!");
        }

        for (StaffEvaluation ev : evals) {
            ev.setStatus(EvaluationStatus.APPROVED);
            ev.setUpdatedAt(LocalDateTime.now());
        }
        staffEvaluationRepository.saveAll(evals);
    }

    @Override
    @Transactional
    public void approveAllUnitsEvaluation(Integer year) {
        int evalYear = (year != null && year > 1900) ? year : LocalDate.now().getYear();
        List<Unit> units = unitRepository.findAll();

        for (Unit unit : units) {
            List<StaffEvaluation> evals = staffEvaluationRepository
                    .findByUnitIdAndEvaluationYearOrderByEvaluationIdAsc(unit.getUnitId(), evalYear);

            if (evals.isEmpty()) continue;

            boolean isSubmitted = evals.stream().anyMatch(e -> e.getStatus() == EvaluationStatus.SUBMITTED);
            if (!isSubmitted) continue;

            int totalStaff = evals.size();
            long excellent = evals.stream().filter(e -> e.getClassification() == EvaluationClassification.EXCELLENT).count();
            int maxAllowed = (int) Math.floor(totalStaff * 0.20);

            // Bỏ qua đơn vị vượt trần
            if (excellent > maxAllowed) continue;

            for (StaffEvaluation ev : evals) {
                ev.setStatus(EvaluationStatus.APPROVED);
                ev.setUpdatedAt(LocalDateTime.now());
            }
            staffEvaluationRepository.saveAll(evals);
        }
    }

    @Override
    @Transactional
    public void transferEmployee(TransferEmployeeRequest request) {
        EmployeeProfile emp = employeeProfileRepository.findById(request.getEmployeeId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy hồ sơ cán bộ #" + request.getEmployeeId()));

        Unit targetUnit = unitRepository.findById(request.getTargetUnitId())
                .orElseThrow(() -> new ResourceNotFoundException("Đơn vị tiếp nhận không tồn tại #" + request.getTargetUnitId()));

        Unit oldUnit = unitRepository.findById(emp.getUnitId()).orElse(null);
        String oldUnitName = oldUnit != null ? oldUnit.getUnitName() : "Đơn vị cũ";

        // Cập nhật đơn vị mới
        emp.setUnitId(targetUnit.getUnitId());
        if (request.getNewPosition() != null && !request.getNewPosition().isBlank()) {
            emp.setCurrentPosition(request.getNewPosition().trim());
        }
        emp.setUpdatedAt(LocalDateTime.now());
        employeeProfileRepository.save(emp);

        // Tự động ghi nhận một mốc Quá trình công tác mới
        String desc = "Điều chuyển từ " + oldUnitName + " sang " + targetUnit.getUnitName();
        if (request.getDecisionNumber() != null && !request.getDecisionNumber().isBlank()) {
            desc += " theo QĐ số " + request.getDecisionNumber().trim();
        }
        if (request.getTransferReason() != null && !request.getTransferReason().isBlank()) {
            desc += ". Lý do: " + request.getTransferReason().trim();
        }

        LocalDate fromDate = LocalDate.now();
        if (request.getEffectiveDate() != null && !request.getEffectiveDate().isBlank()) {
            try {
                fromDate = LocalDate.parse(request.getEffectiveDate().trim());
            } catch (Exception ignored) {}
        }

        WorkHistory history = WorkHistory.builder()
                .employeeId(emp.getEmployeeId())
                .fromDate(fromDate)
                .toDate(null)
                .positionTitle(emp.getCurrentPosition() != null ? emp.getCurrentPosition() : "Cán bộ")
                .workingUnit(targetUnit.getUnitName())
                .jobDescription(desc)
                .build();
        workHistoryRepository.save(history);
    }

    @Override
    @Transactional(readOnly = true)
    public List<com.vanthan.congvienchuc.dto.RetiringSoonEmployeeDTO> getRetiringSoonEmployees() {
        List<Unit> units = unitRepository.findAll();
        Map<Integer, String> unitNameMap = units.stream()
                .collect(Collectors.toMap(Unit::getUnitId, Unit::getUnitName, (a, b) -> a));

        List<EmployeeProfile> employees = employeeProfileRepository.findAll();
        int currentYear = LocalDate.now().getYear();

        List<com.vanthan.congvienchuc.dto.RetiringSoonEmployeeDTO> result = new ArrayList<>();

        for (EmployeeProfile emp : employees) {
            if (emp.isDeleted() || emp.getDateOfBirth() == null) {
                continue;
            }

            int birthYear = emp.getDateOfBirth().getYear();
            int currentAge = currentYear - birthYear;
            boolean isMale = !"nữ".equalsIgnoreCase(emp.getGender());
            int retirementAge = isMale ? 62 : 60;
            int retirementYear = birthYear + retirementAge;
            int yearsLeft = retirementYear - currentYear;

            if (yearsLeft <= 3 && yearsLeft >= -1) {
                result.add(com.vanthan.congvienchuc.dto.RetiringSoonEmployeeDTO.builder()
                        .employeeId(emp.getEmployeeId())
                        .employeeCode(emp.getEmployeeCode())
                        .birthName(emp.getBirthName())
                        .gender(emp.getGender() != null ? emp.getGender() : "Nam")
                        .dateOfBirth(emp.getDateOfBirth())
                        .unitId(emp.getUnitId())
                        .unitName(emp.getUnitId() != null ? unitNameMap.getOrDefault(emp.getUnitId(), "Chưa phân đơn vị") : "Chưa phân đơn vị")
                        .currentPosition(emp.getCurrentPosition() != null ? emp.getCurrentPosition() : "Cán bộ")
                        .civilServiceRank(emp.getCivilServiceRank())
                        .highestQualification(emp.getHighestQualification())
                        .currentAge(currentAge)
                        .retirementAge(retirementAge)
                        .retirementYear(retirementYear)
                        .yearsLeft(yearsLeft)
                        .build());
            }
        }

        result.sort(Comparator.comparingInt(com.vanthan.congvienchuc.dto.RetiringSoonEmployeeDTO::getYearsLeft)
                .thenComparing(com.vanthan.congvienchuc.dto.RetiringSoonEmployeeDTO::getCurrentAge, Comparator.reverseOrder()));

        return result;
    }
}
