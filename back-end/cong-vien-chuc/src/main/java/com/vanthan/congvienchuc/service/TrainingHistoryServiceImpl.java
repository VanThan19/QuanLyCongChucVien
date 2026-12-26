package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.TrainingHistoryDTO;
import com.vanthan.congvienchuc.dto.request.TrainingHistoryRequest;
import com.vanthan.congvienchuc.entity.TrainingHistory;
import com.vanthan.congvienchuc.exception.ForbiddenException;
import com.vanthan.congvienchuc.exception.ResourceNotFoundException;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.TrainingHistoryRepository;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import java.time.LocalDate;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TrainingHistoryServiceImpl implements TrainingHistoryService {

    private static final String SECTION = "Quá trình đào tạo";

    private final TrainingHistoryRepository trainingHistoryRepository;
    private final EmployeeProfileRepository employeeProfileRepository;
    private final EmployeeAccess employeeAccess;
    private final ProfileEditTracker profileEditTracker;

    @Override
    public List<TrainingHistoryDTO> getByEmployeeId(Integer employeeId) {
        ensureEmployeeExists(employeeId);
        if (!employeeAccess.canView(employeeId)) {
            throw new ForbiddenException("Bạn không có quyền xem thông tin quá trình đào tạo của cán bộ này");
        }
        return trainingHistoryRepository.findByEmployeeIdOrderByTrainingIdAsc(employeeId)
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Override
    @Transactional
    public TrainingHistoryDTO create(Integer employeeId, TrainingHistoryRequest request) {
        ensureEmployeeExists(employeeId);
        if (!employeeAccess.canUpdate(employeeId)) {
            throw new ForbiddenException("Bạn chỉ được thêm quá trình đào tạo cho chính mình");
        }
        validateDates(request.getFromDate(), request.getToDate());

        TrainingHistory entity = TrainingHistory.builder()
                .employeeId(employeeId)
                .schoolName(trimToNull(request.getSchoolName()))
                .major(trimToNull(request.getMajor()))
                .fromDate(request.getFromDate())
                .toDate(request.getToDate())
                .trainingType(trimToNull(request.getTrainingType()))
                .certificate(trimToNull(request.getCertificate()))
                .notes(trimToNull(request.getNotes()))
                .build();

        TrainingHistory saved = trainingHistoryRepository.save(entity);
        profileEditTracker.sectionChanged(saved.getEmployeeId(), SECTION, null, describe(saved));
        return toDto(saved);
    }

    @Override
    @Transactional
    public TrainingHistoryDTO update(Integer id, TrainingHistoryRequest request) {
        TrainingHistory entity = trainingHistoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thông tin quá trình đào tạo với ID: " + id));

        if (!employeeAccess.canUpdate(entity.getEmployeeId())) {
            throw new ForbiddenException("Bạn chỉ được cập nhật quá trình đào tạo của chính mình");
        }
        validateDates(request.getFromDate(), request.getToDate());

        String before = describe(entity);
        entity.setSchoolName(trimToNull(request.getSchoolName()));
        entity.setMajor(trimToNull(request.getMajor()));
        entity.setFromDate(request.getFromDate());
        entity.setToDate(request.getToDate());
        entity.setTrainingType(trimToNull(request.getTrainingType()));
        entity.setCertificate(trimToNull(request.getCertificate()));
        entity.setNotes(trimToNull(request.getNotes()));

        TrainingHistory saved = trainingHistoryRepository.save(entity);
        profileEditTracker.sectionChanged(saved.getEmployeeId(), SECTION, before, describe(saved));
        return toDto(saved);
    }

    @Override
    @Transactional
    public void delete(Integer id) {
        TrainingHistory entity = trainingHistoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thông tin quá trình đào tạo với ID: " + id));

        if (!employeeAccess.canUpdate(entity.getEmployeeId())) {
            throw new ForbiddenException("Bạn chỉ được xóa quá trình đào tạo của chính mình");
        }

        trainingHistoryRepository.delete(entity);
        profileEditTracker.sectionChanged(entity.getEmployeeId(), SECTION, describe(entity), null);
    }

    private String describe(TrainingHistory record) {
        return AuditText.of(null, "", record.getSchoolName(), "ngành", record.getMajor(), "từ", record.getFromDate(), "đến", record.getToDate(),
                "hình thức", record.getTrainingType(), "văn bằng", record.getCertificate(), "ghi chú", record.getNotes());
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

    private TrainingHistoryDTO toDto(TrainingHistory entity) {
        return TrainingHistoryDTO.builder()
                .trainingId(entity.getTrainingId())
                .employeeId(entity.getEmployeeId())
                .schoolName(entity.getSchoolName())
                .major(entity.getMajor())
                .fromDate(entity.getFromDate())
                .toDate(entity.getToDate())
                .trainingType(entity.getTrainingType())
                .certificate(entity.getCertificate())
                .notes(entity.getNotes())
                .createdAt(entity.getCreatedAt())
                .build();
    }
}

