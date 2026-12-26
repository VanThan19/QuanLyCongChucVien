package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.DisciplineAndRewardDTO;
import com.vanthan.congvienchuc.dto.request.SaveDisciplineAndRewardRequest;
import com.vanthan.congvienchuc.entity.DisciplineAndReward;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.Unit;
import com.vanthan.congvienchuc.exception.BadRequestException;
import com.vanthan.congvienchuc.exception.ForbiddenException;
import com.vanthan.congvienchuc.exception.ResourceNotFoundException;
import com.vanthan.congvienchuc.repository.DisciplineAndRewardRepository;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.UnitRepository;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class DisciplineAndRewardServiceImpl implements DisciplineAndRewardService {

    private static final String RECORD_NAME = "khen thưởng, kỷ luật";
    private static final DateTimeFormatter DATE_FORMAT = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final DisciplineAndRewardRepository repository;
    private final EmployeeProfileRepository employeeProfileRepository;
    private final UnitRepository unitRepository;
    private final EmployeeAccess employeeAccess;
    private final AuditLogService auditLogService;

    @Override
    @Transactional(readOnly = true)
    public List<DisciplineAndRewardDTO> getByEmployeeId(Integer employeeId) {
        EmployeeProfile emp = employeeProfileRepository.findById(employeeId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy cán bộ với ID: " + employeeId));

        String unitName = getUnitName(emp.getUnitId());
        return repository.findByEmployeeIdOrderByEffectiveDateDesc(employeeId)
                .stream()
                .map(record -> mapToDTO(record, emp, unitName))
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<DisciplineAndRewardDTO> getAllRecords(String recordType) {
        Map<Integer, EmployeeProfile> empMap = employeeProfileRepository.findAll()
                .stream()
                .collect(Collectors.toMap(EmployeeProfile::getEmployeeId, e -> e));

        Map<Integer, String> unitMap = unitRepository.findAll()
                .stream()
                .collect(Collectors.toMap(Unit::getUnitId, Unit::getUnitName));

        List<DisciplineAndReward> list;
        if (recordType != null && !recordType.isBlank()) {
            list = repository.findByRecordTypeOrderByEffectiveDateDesc(recordType.trim().toUpperCase());
        } else {
            list = repository.findAll().stream()
                    .sorted(Comparator.comparing(DisciplineAndReward::getEffectiveDate).reversed())
                    .collect(Collectors.toList());
        }

        return list.stream()
                .map(r -> {
                    EmployeeProfile emp = empMap.get(r.getEmployeeId());
                    String unitName = (emp != null && emp.getUnitId() != null) ? unitMap.get(emp.getUnitId()) : "Chưa xác định";
                    return mapToDTO(r, emp, unitName);
                })
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public DisciplineAndRewardDTO getById(Integer recordId) {
        DisciplineAndReward record = repository.findById(recordId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bản ghi với ID: " + recordId));

        if (!employeeAccess.canView(record.getEmployeeId())) {
            throw new ForbiddenException("Bạn không có quyền xem quyết định này");
        }

        EmployeeProfile emp = employeeProfileRepository.findById(record.getEmployeeId()).orElse(null);
        String unitName = emp != null ? getUnitName(emp.getUnitId()) : null;
        return mapToDTO(record, emp, unitName);
    }

    @Override
    @Transactional
    public DisciplineAndRewardDTO save(SaveDisciplineAndRewardRequest request) {
        EmployeeProfile emp = employeeProfileRepository.findById(request.getEmployeeId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy cán bộ với ID: " + request.getEmployeeId()));

        employeeAccess.requireOtherPerson(request.getEmployeeId(), RECORD_NAME);
        DisciplineAndReward record = DisciplineAndReward.builder()
                .employeeId(request.getEmployeeId())
                .recordType(request.getRecordType().trim().toUpperCase())
                .category(request.getCategory())
                .decisionNumber(request.getDecisionNumber())
                .decisionDate(request.getDecisionDate())
                .effectiveDate(request.getEffectiveDate())
                .expirationDate(expirationOf(request))
                .reason(request.getReason())
                .signerName(request.getSignerName())
                .attachmentUrl(request.getAttachmentUrl())
                .build();

        DisciplineAndReward saved = repository.save(record);
        writeAudit("CREATE", saved, null, describe(saved, emp));
        String unitName = getUnitName(emp.getUnitId());
        return mapToDTO(saved, emp, unitName);
    }

    @Override
    @Transactional
    public DisciplineAndRewardDTO update(Integer recordId, SaveDisciplineAndRewardRequest request) {
        DisciplineAndReward record = repository.findById(recordId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bản ghi với ID: " + recordId));

        EmployeeProfile emp = employeeProfileRepository.findById(request.getEmployeeId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy cán bộ với ID: " + request.getEmployeeId()));

        employeeAccess.requireOtherPerson(record.getEmployeeId(), RECORD_NAME);
        employeeAccess.requireOtherPerson(request.getEmployeeId(), RECORD_NAME);
        String before = describe(record, ownerOf(record));
        record.setEmployeeId(request.getEmployeeId());
        record.setRecordType(request.getRecordType().trim().toUpperCase());
        record.setCategory(request.getCategory());
        record.setDecisionNumber(request.getDecisionNumber());
        record.setDecisionDate(request.getDecisionDate());
        record.setEffectiveDate(request.getEffectiveDate());
        record.setExpirationDate(expirationOf(request));
        record.setReason(request.getReason());
        record.setSignerName(request.getSignerName());
        record.setAttachmentUrl(request.getAttachmentUrl());

        DisciplineAndReward updated = repository.save(record);
        writeAudit("UPDATE", updated, before, describe(updated, emp));
        String unitName = getUnitName(emp.getUnitId());
        return mapToDTO(updated, emp, unitName);
    }

    @Override
    @Transactional
    public void delete(Integer recordId) {
        DisciplineAndReward record = repository.findById(recordId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bản ghi với ID: " + recordId));
        employeeAccess.requireOtherPerson(record.getEmployeeId(), RECORD_NAME);
        String before = describe(record, ownerOf(record));
        repository.delete(record);
        writeAudit("DELETE", record, before, null);
    }

    private EmployeeProfile ownerOf(DisciplineAndReward record) {
        return employeeProfileRepository.findById(record.getEmployeeId()).orElse(null);
    }

    private void writeAudit(String action, DisciplineAndReward record, String before, String after) {
        auditLogService.logByCurrentUser(action, "DisciplineAndReward", String.valueOf(record.getRecordId()), before, after);
    }

    private String describe(DisciplineAndReward record, EmployeeProfile emp) {
        return AuditText.of(emp, isDiscipline(record.getRecordType()) ? "kỷ luật" : "khen thưởng", record.getCategory(),
                "QĐ số", record.getDecisionNumber(), "hiệu lực từ", record.getEffectiveDate(),
                "đến", record.getExpirationDate(), "lý do:", record.getReason());
    }

    @Override
    @Transactional(readOnly = true)
    public List<DisciplineAndRewardDTO> getActiveDisciplines(Integer employeeId) {
        EmployeeProfile emp = employeeProfileRepository.findById(employeeId).orElse(null);
        String unitName = emp != null ? getUnitName(emp.getUnitId()) : null;

        return repository.findActiveDisciplinesByEmployeeId(employeeId, LocalDate.now())
                .stream()
                .filter(r -> r.isDisciplineInForce(LocalDate.now()))
                .map(r -> mapToDTO(r, emp, unitName))
                .collect(Collectors.toList());
    }

    private boolean isDiscipline(String recordType) {
        return "DISCIPLINE".equalsIgnoreCase(recordType.trim());
    }

    /**
     * Không nhập thì tự tính đủ 12 tháng. Được nhập ngày sớm hơn, vì quyết định đang thi hành hết hiệu lực
     * khi có quyết định kỷ luật mới.
     */
    private LocalDate expirationOf(SaveDisciplineAndRewardRequest request) {
        if (!isDiscipline(request.getRecordType())) {
            return null;
        }
        LocalDate latest = DisciplineAndReward.latestDisciplineEnd(request.getEffectiveDate());
        LocalDate requested = request.getExpirationDate();
        if (requested == null) {
            return latest;
        }
        if (requested.isBefore(request.getEffectiveDate()) || requested.isAfter(latest)) {
            throw new BadRequestException("Quyết định kỷ luật có hiệu lực 12 tháng. Ngày hết hiệu lực phải từ "
                    + request.getEffectiveDate().format(DATE_FORMAT) + " đến " + latest.format(DATE_FORMAT) + ".");
        }
        return requested;
    }

    private DisciplineAndRewardDTO mapToDTO(DisciplineAndReward r, EmployeeProfile emp, String unitName) {
        boolean discipline = isDiscipline(r.getRecordType());

        return DisciplineAndRewardDTO.builder()
                .recordId(r.getRecordId())
                .employeeId(r.getEmployeeId())
                .employeeCode(emp != null ? emp.getEmployeeCode() : null)
                .birthName(emp != null ? emp.getBirthName() : null)
                .unitName(unitName)
                .currentPosition(emp != null ? emp.getCurrentPosition() : null)
                .staffCategory(emp != null ? emp.getStaffCategory() : null)
                .recordType(r.getRecordType())
                .recordTypeLabel("REWARD".equalsIgnoreCase(r.getRecordType()) ? "Khen thưởng" : "Kỷ luật")
                .category(r.getCategory())
                .decisionNumber(r.getDecisionNumber())
                .decisionDate(r.getDecisionDate())
                .effectiveDate(r.getEffectiveDate())
                .expirationDate(discipline ? r.disciplineEnd() : null)
                .isActiveDiscipline(discipline && r.isDisciplineInForce(LocalDate.now()))
                .reason(r.getReason())
                .signerName(r.getSignerName())
                .attachmentUrl(r.getAttachmentUrl())
                .createdAt(r.getCreatedAt())
                .build();
    }

    private String getUnitName(Integer unitId) {
        if (unitId == null) return "Chưa xác định";
        return unitRepository.findById(unitId)
                .map(Unit::getUnitName)
                .orElse("Chưa xác định");
    }
}
