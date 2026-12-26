package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.ForeignLanguageDTO;
import com.vanthan.congvienchuc.dto.request.ForeignLanguageRequest;
import com.vanthan.congvienchuc.entity.ForeignLanguage;
import com.vanthan.congvienchuc.exception.ForbiddenException;
import com.vanthan.congvienchuc.exception.ResourceNotFoundException;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.ForeignLanguageRepository;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ForeignLanguageServiceImpl implements ForeignLanguageService {

    private static final String SECTION = "Ngoại ngữ";

    private final ForeignLanguageRepository foreignLanguageRepository;
    private final EmployeeProfileRepository employeeProfileRepository;
    private final EmployeeAccess employeeAccess;
    private final ProfileEditTracker profileEditTracker;

    @Override
    public List<ForeignLanguageDTO> getByEmployeeId(Integer employeeId) {
        ensureEmployeeExists(employeeId);
        if (!employeeAccess.canView(employeeId)) {
            throw new ForbiddenException("Bạn không có quyền xem thông tin ngoại ngữ của cán bộ này");
        }
        return foreignLanguageRepository.findByEmployeeIdOrderByLanguageIdAsc(employeeId)
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Override
    @Transactional
    public ForeignLanguageDTO create(Integer employeeId, ForeignLanguageRequest request) {
        ensureEmployeeExists(employeeId);
        if (!employeeAccess.canUpdate(employeeId)) {
            throw new ForbiddenException("Bạn chỉ được thêm thông tin ngoại ngữ cho chính mình");
        }

        ForeignLanguage entity = ForeignLanguage.builder()
                .employeeId(employeeId)
                .language(trimToNull(request.getLanguage()))
                .level(trimToNull(request.getLevel()))
                .issuer(trimToNull(request.getIssuer()))
                .year(request.getYear())
                .build();

        ForeignLanguage saved = foreignLanguageRepository.save(entity);
        profileEditTracker.sectionChanged(saved.getEmployeeId(), SECTION, null, describe(saved));
        return toDto(saved);
    }

    @Override
    @Transactional
    public ForeignLanguageDTO update(Integer id, ForeignLanguageRequest request) {
        ForeignLanguage entity = foreignLanguageRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thông tin ngoại ngữ với ID: " + id));

        if (!employeeAccess.canUpdate(entity.getEmployeeId())) {
            throw new ForbiddenException("Bạn chỉ được cập nhật thông tin ngoại ngữ của chính mình");
        }

        String before = describe(entity);
        entity.setLanguage(trimToNull(request.getLanguage()));
        entity.setLevel(trimToNull(request.getLevel()));
        entity.setIssuer(trimToNull(request.getIssuer()));
        entity.setYear(request.getYear());

        ForeignLanguage saved = foreignLanguageRepository.save(entity);
        profileEditTracker.sectionChanged(saved.getEmployeeId(), SECTION, before, describe(saved));
        return toDto(saved);
    }

    @Override
    @Transactional
    public void delete(Integer id) {
        ForeignLanguage entity = foreignLanguageRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thông tin ngoại ngữ với ID: " + id));

        if (!employeeAccess.canUpdate(entity.getEmployeeId())) {
            throw new ForbiddenException("Bạn chỉ được xóa thông tin ngoại ngữ của chính mình");
        }

        foreignLanguageRepository.delete(entity);
        profileEditTracker.sectionChanged(entity.getEmployeeId(), SECTION, describe(entity), null);
    }

    private String describe(ForeignLanguage record) {
        return AuditText.of(null, "", record.getLanguage(), "trình độ", record.getLevel(), "nơi cấp", record.getIssuer(), "năm", record.getYear());
    }

    private void ensureEmployeeExists(Integer employeeId) {
        if (employeeId == null || !employeeProfileRepository.existsById(employeeId)) {
            throw new ResourceNotFoundException("Không tìm thấy cán bộ với ID: " + employeeId);
        }
    }

    private String trimToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private ForeignLanguageDTO toDto(ForeignLanguage entity) {
        return ForeignLanguageDTO.builder()
                .languageId(entity.getLanguageId())
                .employeeId(entity.getEmployeeId())
                .language(entity.getLanguage())
                .level(entity.getLevel())
                .issuer(entity.getIssuer())
                .year(entity.getYear())
                .createdAt(entity.getCreatedAt())
                .build();
    }
}
