package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.ContractDTO;
import com.vanthan.congvienchuc.dto.response.ContractExpiringWarningDTO;
import com.vanthan.congvienchuc.dto.request.SaveContractRequest;
import com.vanthan.congvienchuc.entity.Contract;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.StaffCategory;
import com.vanthan.congvienchuc.entity.Unit;
import com.vanthan.congvienchuc.exception.BadRequestException;
import com.vanthan.congvienchuc.exception.ForbiddenException;
import com.vanthan.congvienchuc.exception.ResourceNotFoundException;
import com.vanthan.congvienchuc.repository.ContractRepository;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.UnitRepository;
import com.vanthan.congvienchuc.security.CustomUserDetails;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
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
public class ContractServiceImpl implements ContractService {

    private static final String RECORD_NAME = "hợp đồng";
    private static final String FIXED_TERM = "XAC_DINH_THOI_HAN";
    private static final String INDEFINITE_TERM = "KHONG_XAC_DINH_THOI_HAN";

    private final ContractRepository contractRepository;
    private final EmployeeProfileRepository employeeProfileRepository;
    private final UnitRepository unitRepository;
    private final EmployeeAccess employeeAccess;
    private final AuditLogService auditLogService;

    @Override
    @Transactional(readOnly = true)
    public List<ContractDTO> getContractsByEmployeeId(Integer employeeId) {
        EmployeeProfile employee = employeeProfileRepository.findById(employeeId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy cán bộ với ID: " + employeeId));

        String unitName = getUnitName(employee.getUnitId());

        return contractRepository.findByEmployeeIdOrderByEffectiveDateDesc(employeeId)
                .stream()
                .map(contract -> mapToDTO(contract, employee, unitName))
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<ContractDTO> getAllContracts() {
        Map<Integer, EmployeeProfile> employeeMap = employeeProfileRepository.findAll()
                .stream()
                .collect(Collectors.toMap(EmployeeProfile::getEmployeeId, e -> e));

        Map<Integer, String> unitMap = unitRepository.findAll()
                .stream()
                .collect(Collectors.toMap(Unit::getUnitId, Unit::getUnitName));

        return contractRepository.findAll()
                .stream()
                .sorted(Comparator.comparing(Contract::getEffectiveDate).reversed())
                .map(contract -> {
                    EmployeeProfile emp = employeeMap.get(contract.getEmployeeId());
                    String unitName = (emp != null && emp.getUnitId() != null) ? unitMap.get(emp.getUnitId()) : "Chưa xác định";
                    return mapToDTO(contract, emp, unitName);
                })
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public ContractDTO getContractById(Integer contractId) {
        Contract contract = contractRepository.findById(contractId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy hợp đồng với ID: " + contractId));

        if (!employeeAccess.canView(contract.getEmployeeId())) {
            throw new ForbiddenException("Bạn không có quyền xem hợp đồng này");
        }

        EmployeeProfile emp = employeeProfileRepository.findById(contract.getEmployeeId()).orElse(null);
        String unitName = (emp != null) ? getUnitName(emp.getUnitId()) : null;

        return mapToDTO(contract, emp, unitName);
    }

    @Override
    @Transactional
    public ContractDTO saveContract(SaveContractRequest request) {
        EmployeeProfile employee = employeeProfileRepository.findById(request.getEmployeeId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy cán bộ với ID: " + request.getEmployeeId()));
        employeeAccess.requireOtherPerson(request.getEmployeeId(), RECORD_NAME);
        requireContractStaff(employee);
        validateType(request, null);

        Contract contract = Contract.builder()
                .employeeId(request.getEmployeeId())
                .contractNumber(request.getContractNumber())
                .contractType(request.getContractType())
                .signDate(request.getSignDate())
                .effectiveDate(request.getEffectiveDate())
                .expirationDate(expirationOf(request))
                .positionTitle(request.getPositionTitle() != null ? request.getPositionTitle() : employee.getCurrentPosition())
                .signerName(request.getSignerName())
                .signerPosition(request.getSignerPosition())
                .attachmentUrl(request.getAttachmentUrl())
                .notes(request.getNotes())
                .status(request.getStatus() != null ? request.getStatus() : "ACTIVE")
                .build();

        Contract saved = contractRepository.save(contract);
        writeAudit("CREATE", saved, null, describe(saved, employee));
        String unitName = getUnitName(employee.getUnitId());
        return mapToDTO(saved, employee, unitName);
    }

    @Override
    @Transactional
    public ContractDTO updateContract(Integer contractId, SaveContractRequest request) {
        Contract contract = contractRepository.findById(contractId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy hợp đồng với ID: " + contractId));

        EmployeeProfile employee = employeeProfileRepository.findById(request.getEmployeeId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy cán bộ với ID: " + request.getEmployeeId()));
        employeeAccess.requireOtherPerson(contract.getEmployeeId(), RECORD_NAME);
        employeeAccess.requireOtherPerson(request.getEmployeeId(), RECORD_NAME);
        // Hợp đồng ký từ khi còn là viên chức vẫn sửa được
        if (!request.getEmployeeId().equals(contract.getEmployeeId())) {
            requireContractStaff(employee);
        }
        validateType(request, contract.getContractType());

        String before = describe(contract, ownerOf(contract));
        contract.setEmployeeId(request.getEmployeeId());
        contract.setContractNumber(request.getContractNumber());
        contract.setContractType(request.getContractType());
        contract.setSignDate(request.getSignDate());
        contract.setEffectiveDate(request.getEffectiveDate());
        contract.setExpirationDate(expirationOf(request));
        contract.setPositionTitle(request.getPositionTitle());
        contract.setSignerName(request.getSignerName());
        contract.setSignerPosition(request.getSignerPosition());
        contract.setAttachmentUrl(request.getAttachmentUrl());
        contract.setNotes(request.getNotes());
        if (request.getStatus() != null) {
            contract.setStatus(request.getStatus());
        }

        Contract updated = contractRepository.save(contract);
        writeAudit("UPDATE", updated, before, describe(updated, employee));
        String unitName = getUnitName(employee.getUnitId());
        return mapToDTO(updated, employee, unitName);
    }

    @Override
    @Transactional
    public void deleteContract(Integer contractId) {
        Contract contract = contractRepository.findById(contractId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy hợp đồng với ID: " + contractId));
        employeeAccess.requireOtherPerson(contract.getEmployeeId(), RECORD_NAME);
        String before = describe(contract, ownerOf(contract));
        contractRepository.delete(contract);
        writeAudit("DELETE", contract, before, null);
    }

    private EmployeeProfile ownerOf(Contract contract) {
        return employeeProfileRepository.findById(contract.getEmployeeId()).orElse(null);
    }

    private void writeAudit(String action, Contract contract, String before, String after) {
        auditLogService.logByCurrentUser(action, "Contract", String.valueOf(contract.getContractId()), before, after);
    }

    private String describe(Contract contract, EmployeeProfile emp) {
        return AuditText.of(emp, "hợp đồng số", contract.getContractNumber(), "loại", contract.getContractType(),
                "từ", contract.getEffectiveDate(), "đến", contract.getExpirationDate(), "trạng thái", contract.getStatus());
    }

    @Override
    @Transactional(readOnly = true)
    public List<ContractExpiringWarningDTO> getExpiringContractWarnings(Integer unitId, Integer daysThreshold) {
        int threshold = (daysThreshold != null && daysThreshold > 0) ? daysThreshold : 60;
        LocalDate today = LocalDate.now();

        Integer effectiveUnitId = unitId;
        CustomUserDetails currentUser = employeeAccess.currentUserOrNull();
        if (currentUser != null && !employeeAccess.isStaff(currentUser)
                && currentUser.getRoleCodes().contains("UNIT_MANAGER")) {
            effectiveUnitId = currentUser.getUser().getUnitId();
            if (effectiveUnitId == null) {
                return List.of();
            }
        }

        List<EmployeeProfile> employees;
        if (effectiveUnitId != null && effectiveUnitId > 0) {
            employees = employeeProfileRepository.findByUnitIdAndDeletedFalseOrderByEmployeeIdAsc(effectiveUnitId);
        } else {
            employees = employeeProfileRepository.findAll();
        }

        Map<Integer, String> unitMap = unitRepository.findAll()
                .stream()
                .collect(Collectors.toMap(Unit::getUnitId, Unit::getUnitName));

        List<ContractExpiringWarningDTO> warnings = new ArrayList<>();

        for (EmployeeProfile emp : employees) {
            if (emp.getStaffCategory() == StaffCategory.CONG_CHUC) {
                continue;
            }
            List<Contract> contracts = contractRepository.findByEmployeeIdOrderByEffectiveDateDesc(emp.getEmployeeId());
            if (contracts.isEmpty()) {
                continue;
            }

            // Hợp đồng mới nhất
            Contract latest = contracts.get(0);
            if (!"ACTIVE".equalsIgnoreCase(latest.getStatus())) {
                continue;
            }

            String contractTypeName = getContractTypeName(latest.getContractType());
            String unitName = emp.getUnitId() != null ? unitMap.get(emp.getUnitId()) : "Chưa xác định";

            if (INDEFINITE_TERM.equalsIgnoreCase(latest.getContractType()) || latest.getExpirationDate() == null) {
                warnings.add(ContractExpiringWarningDTO.builder()
                        .contractId(latest.getContractId())
                        .employeeId(emp.getEmployeeId())
                        .employeeCode(emp.getEmployeeCode())
                        .birthName(emp.getBirthName())
                        .unitName(unitName)
                        .currentPosition(emp.getCurrentPosition())
                        .contractNumber(latest.getContractNumber())
                        .contractType(latest.getContractType())
                        .contractTypeName(contractTypeName)
                        .effectiveDate(latest.getEffectiveDate())
                        .expirationDate(null)
                        .daysRemaining(null)
                        .warningLevel("INDEFINITE")
                        .status(latest.getStatus())
                        .signerName(latest.getSignerName())
                        .build());
            } else {
                long daysRemaining = ChronoUnit.DAYS.between(today, latest.getExpirationDate());
                String warningLevel;

                if (daysRemaining < 0) {
                    warningLevel = "EXPIRED";
                } else if (daysRemaining <= 30) {
                    warningLevel = "EXPIRING_30";
                } else if (daysRemaining <= 60) {
                    warningLevel = "EXPIRING_60";
                } else {
                    warningLevel = "ACTIVE";
                }

                // Nếu yêu cầu lọc theo ngưỡng ngày hoặc lấy tất cả cảnh báo
                if (daysRemaining <= threshold) {
                    warnings.add(ContractExpiringWarningDTO.builder()
                            .contractId(latest.getContractId())
                            .employeeId(emp.getEmployeeId())
                            .employeeCode(emp.getEmployeeCode())
                            .birthName(emp.getBirthName())
                            .unitName(unitName)
                            .currentPosition(emp.getCurrentPosition())
                            .contractNumber(latest.getContractNumber())
                            .contractType(latest.getContractType())
                            .contractTypeName(contractTypeName)
                            .effectiveDate(latest.getEffectiveDate())
                            .expirationDate(latest.getExpirationDate())
                            .daysRemaining(daysRemaining)
                            .warningLevel(warningLevel)
                            .status(latest.getStatus())
                            .signerName(latest.getSignerName())
                            .build());
                }
            }
        }

        // Sắp xếp: EXPIRED trước, sau đó EXPIRING_30, EXPIRING_60, ACTIVE, INDEFINITE
        return warnings.stream()
                .sorted(Comparator.comparingInt(w -> {
                    switch (w.getWarningLevel()) {
                        case "EXPIRED": return 1;
                        case "EXPIRING_30": return 2;
                        case "EXPIRING_60": return 3;
                        case "ACTIVE": return 4;
                        default: return 5;
                    }
                }))
                .collect(Collectors.toList());
    }

    /** Công chức được tuyển dụng và bổ nhiệm vào ngạch bằng quyết định, chỉ viên chức mới ký hợp đồng làm việc. */
    private void requireContractStaff(EmployeeProfile employee) {
        if (employee.getStaffCategory() == StaffCategory.CONG_CHUC) {
            throw new BadRequestException("Cán bộ này là công chức, làm việc theo quyết định tuyển dụng, bổ nhiệm nên không lập hợp đồng làm việc.");
        }
    }

    /**
     * Viên chức chỉ có hai loại hợp đồng làm việc (Điều 22 Nghị định 259/2026/NĐ-CP). Hợp đồng thử việc lập từ trước
     * vẫn sửa được các thông tin khác, nhưng không lập mới hay chuyển hợp đồng khác sang loại này.
     */
    private void validateType(SaveContractRequest request, String currentType) {
        String type = request.getContractType();
        if (!FIXED_TERM.equals(type) && !INDEFINITE_TERM.equals(type) && !type.equals(currentType)) {
            throw new BadRequestException("Hợp đồng làm việc chỉ có hai loại: xác định thời hạn và không xác định thời hạn.");
        }
        if (FIXED_TERM.equals(type) && (request.getExpirationDate() == null
                || !request.getExpirationDate().isAfter(request.getEffectiveDate()))) {
            throw new BadRequestException("Hợp đồng xác định thời hạn phải có ngày hết hạn sau ngày có hiệu lực.");
        }
    }

    private LocalDate expirationOf(SaveContractRequest request) {
        return INDEFINITE_TERM.equals(request.getContractType()) ? null : request.getExpirationDate();
    }

    private ContractDTO mapToDTO(Contract contract, EmployeeProfile emp, String unitName) {
        return ContractDTO.builder()
                .contractId(contract.getContractId())
                .employeeId(contract.getEmployeeId())
                .employeeCode(emp != null ? emp.getEmployeeCode() : null)
                .birthName(emp != null ? emp.getBirthName() : null)
                .unitName(unitName)
                .contractNumber(contract.getContractNumber())
                .contractType(contract.getContractType())
                .contractTypeName(getContractTypeName(contract.getContractType()))
                .signDate(contract.getSignDate())
                .effectiveDate(contract.getEffectiveDate())
                .expirationDate(contract.getExpirationDate())
                .positionTitle(contract.getPositionTitle())
                .signerName(contract.getSignerName())
                .signerPosition(contract.getSignerPosition())
                .attachmentUrl(contract.getAttachmentUrl())
                .notes(contract.getNotes())
                .status(contract.getStatus())
                .createdAt(contract.getCreatedAt())
                .build();
    }

    private String getUnitName(Integer unitId) {
        if (unitId == null) return "Chưa xác định";
        return unitRepository.findById(unitId)
                .map(Unit::getUnitName)
                .orElse("Chưa xác định");
    }

    private String getContractTypeName(String type) {
        if (type == null) return "Không xác định";
        switch (type) {
            case "THU_VIEC":
                return "Thử việc / tập sự (loại cũ)";
            case FIXED_TERM:
                return "Hợp đồng làm việc xác định thời hạn";
            case INDEFINITE_TERM:
                return "Hợp đồng làm việc không xác định thời hạn";
            default:
                return type;
        }
    }
}
