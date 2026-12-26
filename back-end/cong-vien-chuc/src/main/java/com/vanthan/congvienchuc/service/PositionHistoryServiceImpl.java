package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.PositionHistoryDTO;
import com.vanthan.congvienchuc.dto.request.PositionHistoryRequest;
import com.vanthan.congvienchuc.entity.PositionHistory;
import com.vanthan.congvienchuc.exception.ForbiddenException;
import com.vanthan.congvienchuc.exception.ResourceNotFoundException;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.PositionHistoryRepository;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import java.time.LocalDate;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PositionHistoryServiceImpl implements PositionHistoryService {

    private static final String SECTION = "Lịch sử chức vụ";

    private final PositionHistoryRepository positionHistoryRepository;
    private final EmployeeProfileRepository employeeProfileRepository;
    private final EmployeeAccess employeeAccess;
    private final ProfileEditTracker profileEditTracker;

    @Override
    public List<PositionHistoryDTO> getByEmployeeId(Integer employeeId) {
        ensureEmployeeExists(employeeId);
        if (!employeeAccess.canView(employeeId)) {
            throw new ForbiddenException("Bạn không có quyền xem thông tin lịch sử chức vụ của cán bộ này");
        }
        return positionHistoryRepository.findByEmployeeIdOrderByPositionHistoryIdAsc(employeeId)
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Override
    @Transactional
    public PositionHistoryDTO create(Integer employeeId, PositionHistoryRequest request) {
        ensureEmployeeExists(employeeId);
        if (!employeeAccess.canUpdate(employeeId)) {
            throw new ForbiddenException("Bạn chỉ được thêm lịch sử chức vụ cho chính mình");
        }
        validateDates(request.getFromDate(), request.getToDate());

        PositionHistory entity = PositionHistory.builder()
                .employeeId(employeeId)
                .positionTitle(trimToNull(request.getPositionTitle()))
                .unitName(trimToNull(request.getUnitName()))
                .fromDate(request.getFromDate())
                .toDate(request.getToDate())
                .decisionNumber(trimToNull(request.getDecisionNumber()))
                .decisionDate(request.getDecisionDate())
                .notes(trimToNull(request.getNotes()))
                .build();

        PositionHistory saved = positionHistoryRepository.save(entity);
        profileEditTracker.sectionChanged(saved.getEmployeeId(), SECTION, null, describe(saved));
        return toDto(saved);
    }

    @Override
    @Transactional
    public PositionHistoryDTO update(Integer id, PositionHistoryRequest request) {
        PositionHistory entity = positionHistoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thông tin lịch sử chức vụ với ID: " + id));

        if (!employeeAccess.canUpdate(entity.getEmployeeId())) {
            throw new ForbiddenException("Bạn chỉ được cập nhật lịch sử chức vụ của chính mình");
        }
        validateDates(request.getFromDate(), request.getToDate());

        String before = describe(entity);
        entity.setPositionTitle(trimToNull(request.getPositionTitle()));
        entity.setUnitName(trimToNull(request.getUnitName()));
        entity.setFromDate(request.getFromDate());
        entity.setToDate(request.getToDate());
        entity.setDecisionNumber(trimToNull(request.getDecisionNumber()));
        entity.setDecisionDate(request.getDecisionDate());
        entity.setNotes(trimToNull(request.getNotes()));

        PositionHistory saved = positionHistoryRepository.save(entity);
        profileEditTracker.sectionChanged(saved.getEmployeeId(), SECTION, before, describe(saved));
        return toDto(saved);
    }

    @Override
    @Transactional
    public void delete(Integer id) {
        PositionHistory entity = positionHistoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thông tin lịch sử chức vụ với ID: " + id));

        if (!employeeAccess.canUpdate(entity.getEmployeeId())) {
            throw new ForbiddenException("Bạn chỉ được xóa lịch sử chức vụ của chính mình");
        }

        positionHistoryRepository.delete(entity);
        profileEditTracker.sectionChanged(entity.getEmployeeId(), SECTION, describe(entity), null);
    }

    private String describe(PositionHistory record) {
        return AuditText.of(null, "", record.getPositionTitle(), "tại", record.getUnitName(), "từ", record.getFromDate(), "đến", record.getToDate(),
                "QĐ số", record.getDecisionNumber(), "ngày ký", record.getDecisionDate(), "ghi chú", record.getNotes());
    }

    private void ensureEmployeeExists(Integer employeeId) {
        if (employeeId == null || !employeeProfileRepository.existsById(employeeId)) {
            throw new ResourceNotFoundException("Không tìm thấy cán bộ với ID: " + employeeId);
        }
    }

    private void validateDates(LocalDate fromDate, LocalDate toDate) {
        if (fromDate != null && toDate != null && toDate.isBefore(fromDate)) {
            throw new IllegalArgumentException("Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu");
        }
    }

    private String trimToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private PositionHistoryDTO toDto(PositionHistory entity) {
        return PositionHistoryDTO.builder()
                .positionHistoryId(entity.getPositionHistoryId())
                .employeeId(entity.getEmployeeId())
                .positionTitle(entity.getPositionTitle())
                .unitName(entity.getUnitName())
                .fromDate(entity.getFromDate())
                .toDate(entity.getToDate())
                .decisionNumber(entity.getDecisionNumber())
                .decisionDate(entity.getDecisionDate())
                .notes(entity.getNotes())
                .createdAt(entity.getCreatedAt())
                .build();
    }
}
