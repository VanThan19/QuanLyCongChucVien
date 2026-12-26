package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.WorkHistoryDTO;
import com.vanthan.congvienchuc.dto.request.WorkHistoryRequest;
import com.vanthan.congvienchuc.entity.WorkHistory;
import com.vanthan.congvienchuc.exception.ForbiddenException;
import com.vanthan.congvienchuc.exception.ResourceNotFoundException;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.WorkHistoryRepository;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import java.time.LocalDate;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class WorkHistoryServiceImpl implements WorkHistoryService {

    private static final String SECTION = "Quá trình công tác";

    private final WorkHistoryRepository workHistoryRepository;
    private final EmployeeProfileRepository employeeProfileRepository;
    private final EmployeeAccess employeeAccess;
    private final ProfileEditTracker profileEditTracker;

    @Override
    public List<WorkHistoryDTO> getByEmployeeId(Integer employeeId) {
        ensureEmployeeExists(employeeId);
        if (!employeeAccess.canView(employeeId)) {
            throw new ForbiddenException("Bạn không có quyền xem thông tin quá trình công tác của cán bộ này");
        }
        return workHistoryRepository.findByEmployeeIdOrderByWorkIdAsc(employeeId)
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Override
    @Transactional
    public WorkHistoryDTO create(Integer employeeId, WorkHistoryRequest request) {
        ensureEmployeeExists(employeeId);
        if (!employeeAccess.canUpdate(employeeId)) {
            throw new ForbiddenException("Bạn chỉ được thêm quá trình công tác cho chính mình");
        }
        validateDates(request.getFromDate(), request.getToDate());

        WorkHistory entity = WorkHistory.builder()
                .employeeId(employeeId)
                .fromDate(request.getFromDate())
                .toDate(request.getToDate())
                .positionTitle(trimToNull(request.getPositionTitle()))
                .workingUnit(trimToNull(request.getWorkingUnit()))
                .jobDescription(trimToNull(request.getJobDescription()))
                .notes(trimToNull(request.getNotes()))
                .build();

        WorkHistory saved = workHistoryRepository.save(entity);
        profileEditTracker.sectionChanged(saved.getEmployeeId(), SECTION, null, describe(saved));
        return toDto(saved);
    }

    @Override
    @Transactional
    public WorkHistoryDTO update(Integer id, WorkHistoryRequest request) {
        WorkHistory entity = workHistoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thông tin quá trình công tác với ID: " + id));

        if (!employeeAccess.canUpdate(entity.getEmployeeId())) {
            throw new ForbiddenException("Bạn chỉ được cập nhật quá trình công tác của chính mình");
        }
        validateDates(request.getFromDate(), request.getToDate());

        String before = describe(entity);
        entity.setFromDate(request.getFromDate());
        entity.setToDate(request.getToDate());
        entity.setPositionTitle(trimToNull(request.getPositionTitle()));
        entity.setWorkingUnit(trimToNull(request.getWorkingUnit()));
        entity.setJobDescription(trimToNull(request.getJobDescription()));
        entity.setNotes(trimToNull(request.getNotes()));

        WorkHistory saved = workHistoryRepository.save(entity);
        profileEditTracker.sectionChanged(saved.getEmployeeId(), SECTION, before, describe(saved));
        return toDto(saved);
    }

    @Override
    @Transactional
    public void delete(Integer id) {
        WorkHistory entity = workHistoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thông tin quá trình công tác với ID: " + id));

        if (!employeeAccess.canUpdate(entity.getEmployeeId())) {
            throw new ForbiddenException("Bạn chỉ được xóa quá trình công tác của chính mình");
        }

        workHistoryRepository.delete(entity);
        profileEditTracker.sectionChanged(entity.getEmployeeId(), SECTION, describe(entity), null);
    }

    private String describe(WorkHistory record) {
        return AuditText.of(null, "", record.getPositionTitle(), "tại", record.getWorkingUnit(), "từ", record.getFromDate(), "đến", record.getToDate(),
                "công việc", record.getJobDescription(), "ghi chú", record.getNotes());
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

    private WorkHistoryDTO toDto(WorkHistory entity) {
        return WorkHistoryDTO.builder()
                .workId(entity.getWorkId())
                .employeeId(entity.getEmployeeId())
                .fromDate(entity.getFromDate())
                .toDate(entity.getToDate())
                .positionTitle(entity.getPositionTitle())
                .workingUnit(entity.getWorkingUnit())
                .jobDescription(entity.getJobDescription())
                .notes(entity.getNotes())
                .createdAt(entity.getCreatedAt())
                .build();
    }
}
