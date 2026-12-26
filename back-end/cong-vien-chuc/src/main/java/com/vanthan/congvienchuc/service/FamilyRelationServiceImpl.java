package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.FamilyRelationDTO;
import com.vanthan.congvienchuc.dto.request.FamilyRelationRequest;
import com.vanthan.congvienchuc.entity.FamilyRelation;
import com.vanthan.congvienchuc.exception.ForbiddenException;
import com.vanthan.congvienchuc.exception.ResourceNotFoundException;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.FamilyRelationRepository;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class FamilyRelationServiceImpl implements FamilyRelationService {

    private static final String SECTION = "Quan hệ gia đình";

    private final FamilyRelationRepository familyRelationRepository;
    private final EmployeeProfileRepository employeeProfileRepository;
    private final EmployeeAccess employeeAccess;
    private final ProfileEditTracker profileEditTracker;

    @Override
    public List<FamilyRelationDTO> getByEmployeeId(Integer employeeId) {
        ensureEmployeeExists(employeeId);
        if (!employeeAccess.canView(employeeId)) {
            throw new ForbiddenException("Bạn không có quyền xem thông tin quan hệ gia đình của cán bộ này");
        }
        return familyRelationRepository.findByEmployeeIdOrderByRelationIdAsc(employeeId)
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Override
    @Transactional
    public FamilyRelationDTO create(Integer employeeId, FamilyRelationRequest request) {
        ensureEmployeeExists(employeeId);
        if (!employeeAccess.canUpdate(employeeId)) {
            throw new ForbiddenException("Bạn chỉ được thêm quan hệ gia đình cho chính mình");
        }

        FamilyRelation entity = FamilyRelation.builder()
                .employeeId(employeeId)
                .relationship(trimToNull(request.getRelationship()))
                .fullName(trimToNull(request.getFullName()))
                .yearOfBirth(request.getYearOfBirth())
                .occupation(trimToNull(request.getOccupation()))
                .workplace(trimToNull(request.getWorkplace()))
                .address(trimToNull(request.getAddress()))
                .details(trimToNull(request.getDetails()))
                .side(request.getSide())
                .build();

        FamilyRelation saved = familyRelationRepository.save(entity);
        profileEditTracker.sectionChanged(saved.getEmployeeId(), SECTION, null, describe(saved));
        return toDto(saved);
    }

    @Override
    @Transactional
    public FamilyRelationDTO update(Integer id, FamilyRelationRequest request) {
        FamilyRelation entity = familyRelationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy quan hệ gia đình với ID: " + id));

        if (!employeeAccess.canUpdate(entity.getEmployeeId())) {
            throw new ForbiddenException("Bạn chỉ được cập nhật quan hệ gia đình của chính mình");
        }

        String before = describe(entity);
        entity.setRelationship(trimToNull(request.getRelationship()));
        entity.setFullName(trimToNull(request.getFullName()));
        entity.setYearOfBirth(request.getYearOfBirth());
        entity.setOccupation(trimToNull(request.getOccupation()));
        entity.setWorkplace(trimToNull(request.getWorkplace()));
        entity.setAddress(trimToNull(request.getAddress()));
        entity.setDetails(trimToNull(request.getDetails()));
        entity.setSide(request.getSide());

        FamilyRelation saved = familyRelationRepository.save(entity);
        profileEditTracker.sectionChanged(saved.getEmployeeId(), SECTION, before, describe(saved));
        return toDto(saved);
    }

    @Override
    @Transactional
    public void delete(Integer id) {
        FamilyRelation entity = familyRelationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy quan hệ gia đình với ID: " + id));

        if (!employeeAccess.canUpdate(entity.getEmployeeId())) {
            throw new ForbiddenException("Bạn chỉ được xóa quan hệ gia đình của chính mình");
        }

        familyRelationRepository.delete(entity);
        profileEditTracker.sectionChanged(entity.getEmployeeId(), SECTION, describe(entity), null);
    }

    private String describe(FamilyRelation record) {
        return AuditText.of(null, "", record.getRelationship(), "", record.getFullName(), "sinh năm", record.getYearOfBirth(), "nghề nghiệp", record.getOccupation(),
                "nơi làm việc", record.getWorkplace(), "nơi ở", record.getAddress(), "chi tiết", record.getDetails());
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

    private FamilyRelationDTO toDto(FamilyRelation entity) {
        return FamilyRelationDTO.builder()
                .relationId(entity.getRelationId())
                .employeeId(entity.getEmployeeId())
                .relationship(entity.getRelationship())
                .fullName(entity.getFullName())
                .yearOfBirth(entity.getYearOfBirth())
                .occupation(entity.getOccupation())
                .workplace(entity.getWorkplace())
                .address(entity.getAddress())
                .details(entity.getDetails())
                .side(entity.getSide())
                .createdAt(entity.getCreatedAt())
                .build();
    }
}

