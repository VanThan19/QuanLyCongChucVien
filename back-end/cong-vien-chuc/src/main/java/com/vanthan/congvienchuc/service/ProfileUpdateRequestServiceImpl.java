package com.vanthan.congvienchuc.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vanthan.congvienchuc.dto.CreateProfileUpdateRequest;
import com.vanthan.congvienchuc.dto.ProfileUpdateRequestDTO;
import com.vanthan.congvienchuc.dto.ReviewProfileUpdateRequest;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.ProfileUpdateRequest;
import com.vanthan.congvienchuc.entity.RequestStatus;
import com.vanthan.congvienchuc.entity.User;
import com.vanthan.congvienchuc.exception.ForbiddenException;
import com.vanthan.congvienchuc.exception.ResourceNotFoundException;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.ProfileUpdateRequestRepository;
import com.vanthan.congvienchuc.repository.UserRepository;
import com.vanthan.congvienchuc.security.CustomUserDetails;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class ProfileUpdateRequestServiceImpl implements ProfileUpdateRequestService {

    private static final Set<String> STAFF_ROLES = Set.of("ADMIN", "HR_MANAGER", "HR_OFFICER");

    private final ProfileUpdateRequestRepository profileUpdateRequestRepository;
    private final EmployeeProfileRepository employeeProfileRepository;
    private final UserRepository userRepository;
    private final EmployeeAccess employeeAccess;
    private final ObjectMapper objectMapper;

    public ProfileUpdateRequestServiceImpl(
            ProfileUpdateRequestRepository profileUpdateRequestRepository,
            EmployeeProfileRepository employeeProfileRepository,
            UserRepository userRepository,
            EmployeeAccess employeeAccess) {
        this.profileUpdateRequestRepository = profileUpdateRequestRepository;
        this.employeeProfileRepository = employeeProfileRepository;
        this.userRepository = userRepository;
        this.employeeAccess = employeeAccess;
        this.objectMapper = new ObjectMapper();
    }

    @Override
    public List<ProfileUpdateRequestDTO> getByEmployeeId(Integer employeeId) {
        ensureEmployeeExists(employeeId);
        if (!employeeAccess.canView(employeeId)) {
            throw new ForbiddenException("Bạn không có quyền xem yêu cầu bổ sung lý lịch của cán bộ này");
        }

        List<ProfileUpdateRequest> requests = profileUpdateRequestRepository
                .findByEmployeeIdOrderByRequestIdDesc(employeeId);
        return mapToDtos(requests);
    }

    @Override
    public List<ProfileUpdateRequestDTO> getAll(RequestStatus status) {
        CustomUserDetails currentUser = employeeAccess.requireUser();

        if (isUnitManager(currentUser)) {
            Integer unitId = currentUser.getUser().getUnitId();
            if (unitId == null) {
                return List.of();
            }
            List<ProfileUpdateRequest> requests = (status != null)
                    ? profileUpdateRequestRepository.findByUnitIdAndRequestStatusOrderByRequestIdDesc(unitId, status)
                    : profileUpdateRequestRepository.findByUnitIdOrderByRequestIdDesc(unitId);
            return mapToDtos(requests);
        }

        if (!isStaff(currentUser)) {
            throw new ForbiddenException("Chỉ cán bộ nhân sự, quản trị viên và trưởng đơn vị mới có quyền xem danh sách yêu cầu");
        }

        List<ProfileUpdateRequest> requests = (status != null)
                ? profileUpdateRequestRepository.findByRequestStatusOrderByRequestIdDesc(status)
                : profileUpdateRequestRepository.findAllByOrderByRequestIdDesc();

        return mapToDtos(requests);
    }

    @Override
    public ProfileUpdateRequestDTO getById(Long requestId) {
        ProfileUpdateRequest entity = getEntity(requestId);
        if (!employeeAccess.canView(entity.getEmployeeId())) {
            throw new ForbiddenException("Bạn không có quyền xem chi tiết yêu cầu này");
        }
        return mapToDtos(List.of(entity)).get(0);
    }

    @Override
    @Transactional
    public ProfileUpdateRequestDTO create(Integer employeeId, CreateProfileUpdateRequest request) {
        ensureEmployeeExists(employeeId);
        if (!employeeAccess.canUpdate(employeeId)) {
            throw new ForbiddenException("Bạn chỉ được gửi yêu cầu bổ sung lý lịch cho chính mình");
        }

        CustomUserDetails currentUser = employeeAccess.requireUser();
        Integer requesterId = currentUser.getUser().getUserId();

        String jsonChanges = buildJsonChanges(request);

        ProfileUpdateRequest entity = ProfileUpdateRequest.builder()
                .employeeId(employeeId)
                .requestedBy(requesterId)
                .requestTitle(trimToNull(request.getRequestTitle()))
                .requestDescription(trimToNull(request.getRequestDescription()))
                .requestedChanges(jsonChanges)
                .requestStatus(RequestStatus.PENDING)
                .build();

        ProfileUpdateRequest saved = profileUpdateRequestRepository.save(entity);
        return toDto(saved, currentUser.getUser(), null);
    }

    @Override
    @Transactional
    public ProfileUpdateRequestDTO review(Long requestId, ReviewProfileUpdateRequest request) {
        CustomUserDetails currentUser = employeeAccess.requireUser();
        ProfileUpdateRequest entity = getEntity(requestId);

        if (isUnitManager(currentUser)) {
            Integer unitId = currentUser.getUser().getUnitId();
            EmployeeProfile emp = employeeProfileRepository.findById(entity.getEmployeeId()).orElse(null);
            if (emp == null || !Objects.equals(emp.getUnitId(), unitId)) {
                throw new ForbiddenException("Trưởng đơn vị chỉ được xét duyệt yêu cầu của cán bộ trực thuộc đơn vị mình");
            }
        } else if (!isStaff(currentUser)) {
            throw new ForbiddenException("Bạn không có quyền phê duyệt hoặc từ chối yêu cầu bổ sung lý lịch");
        }

        if (request.getStatus() != RequestStatus.APPROVED && request.getStatus() != RequestStatus.REJECTED) {
            throw new IllegalArgumentException("Trạng thái xử lý chỉ có thể là APPROVED hoặc REJECTED");
        }

        if (entity.getRequestStatus() != RequestStatus.PENDING) {
            throw new IllegalStateException("Yêu cầu này đã được xử lý trước đó hoặc đã bị hủy");
        }

        entity.setRequestStatus(request.getStatus());
        entity.setReviewedBy(currentUser.getUser().getUserId());
        entity.setReviewedAt(LocalDateTime.now());
        entity.setReviewComment(trimToNull(request.getReviewComment()));

        if (request.getStatus() == RequestStatus.APPROVED) {
            applyApprovedChanges(entity);
        }

        ProfileUpdateRequest saved = profileUpdateRequestRepository.save(entity);
        User requester = userRepository.findById(saved.getRequestedBy()).orElse(null);
        return toDto(saved, requester, currentUser.getUser());
    }

    @Override
    @Transactional
    public ProfileUpdateRequestDTO cancel(Long requestId) {
        ProfileUpdateRequest entity = getEntity(requestId);
        CustomUserDetails currentUser = employeeAccess.requireUser();

        boolean isRequester = Objects.equals(entity.getRequestedBy(), currentUser.getUser().getUserId());
        boolean isOwner = employeeAccess.canUpdate(entity.getEmployeeId());

        if (!isRequester && !isOwner) {
            throw new ForbiddenException("Bạn không có quyền hủy yêu cầu này");
        }

        if (entity.getRequestStatus() != RequestStatus.PENDING) {
            throw new IllegalStateException("Chỉ có thể hủy yêu cầu đang ở trạng thái chờ duyệt (PENDING)");
        }

        entity.setRequestStatus(RequestStatus.CANCELLED);
        ProfileUpdateRequest saved = profileUpdateRequestRepository.save(entity);

        User requester = userRepository.findById(saved.getRequestedBy()).orElse(null);
        User reviewer = saved.getReviewedBy() != null ? userRepository.findById(saved.getReviewedBy()).orElse(null) : null;
        return toDto(saved, requester, reviewer);
    }

    private ProfileUpdateRequest getEntity(Long requestId) {
        return profileUpdateRequestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy yêu cầu bổ sung lý lịch với ID: " + requestId));
    }

    private void ensureEmployeeExists(Integer employeeId) {
        if (employeeId == null || !employeeProfileRepository.existsById(employeeId)) {
            throw new ResourceNotFoundException("Không tìm thấy cán bộ với ID: " + employeeId);
        }
    }

    private boolean isStaff(CustomUserDetails currentUser) {
        return currentUser.getRoleCodes().stream().anyMatch(STAFF_ROLES::contains);
    }

    private boolean isUnitManager(CustomUserDetails currentUser) {
        return currentUser.getRoleCodes().contains("UNIT_MANAGER");
    }

    private String trimToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private String buildJsonChanges(CreateProfileUpdateRequest request) {
        if (request.getRequestedChanges() != null && isValidJson(request.getRequestedChanges())) {
            return request.getRequestedChanges().trim();
        }

        Map<String, String> map = new LinkedHashMap<>();
        if (request.getField() != null) map.put("field", request.getField());
        if (request.getCurrentValue() != null) map.put("currentValue", request.getCurrentValue());
        if (request.getRequestedValue() != null) map.put("requestedValue", request.getRequestedValue());

        if (map.isEmpty()) {
            return null;
        }

        try {
            return objectMapper.writeValueAsString(map);
        } catch (JsonProcessingException e) {
            return null;
        }
    }

    private boolean isValidJson(String json) {
        try {
            objectMapper.readTree(json);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    private List<ProfileUpdateRequestDTO> mapToDtos(List<ProfileUpdateRequest> requests) {
        Set<Integer> userIds = requests.stream()
                .flatMap(r -> Stream.of(r.getRequestedBy(), r.getReviewedBy()))
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        Map<Integer, User> userMap = userRepository.findAllById(userIds).stream()
                .collect(Collectors.toMap(User::getUserId, Function.identity()));

        return requests.stream()
                .map(r -> toDto(r, userMap.get(r.getRequestedBy()), userMap.get(r.getReviewedBy())))
                .toList();
    }

    private ProfileUpdateRequestDTO toDto(ProfileUpdateRequest entity, User requester, User reviewer) {
        return ProfileUpdateRequestDTO.builder()
                .requestId(entity.getRequestId())
                .employeeId(entity.getEmployeeId())
                .requestedBy(entity.getRequestedBy())
                .requesterName(requester != null ? requester.getFullName() : null)
                .requestTitle(entity.getRequestTitle())
                .requestDescription(entity.getRequestDescription())
                .requestedChanges(entity.getRequestedChanges())
                .requestStatus(entity.getRequestStatus())
                .reviewedBy(entity.getReviewedBy())
                .reviewerName(reviewer != null ? reviewer.getFullName() : null)
                .reviewedAt(entity.getReviewedAt())
                .reviewComment(entity.getReviewComment())
                .createdAt(entity.getCreatedAt())
                .updatedAt(entity.getUpdatedAt())
                .build();
    }

    private void applyApprovedChanges(ProfileUpdateRequest entity) {
        if (entity.getEmployeeId() == null) return;
        EmployeeProfile profile = employeeProfileRepository.findById(entity.getEmployeeId()).orElse(null);
        if (profile == null) return;

        try {
            String json = entity.getRequestedChanges();
            if (json != null && !json.isBlank()) {
                JsonNode root = objectMapper.readTree(json);
                String field = root.has("field") ? root.get("field").asText("") : "";
                String requestedValue = root.has("requestedValue") ? root.get("requestedValue").asText("") : "";

                if (!requestedValue.isBlank()) {
                    applyFieldToProfile(profile, field, requestedValue);
                }

                root.fields().forEachRemaining(entry -> {
                    String key = entry.getKey();
                    if (!List.of("field", "currentValue", "requestedValue").contains(key)) {
                        applyFieldToProfile(profile, key, entry.getValue().asText());
                    }
                });
            }
            employeeProfileRepository.save(profile);
        } catch (Exception ignored) {
        }
    }

    private void applyFieldToProfile(EmployeeProfile profile, String field, String value) {
        if (field == null || value == null) return;
        String f = field.trim().toLowerCase();
        String val = value.trim();

        if (f.contains("chức vụ") || f.equals("currentposition")) {
            profile.setCurrentPosition(val);
        } else if (f.contains("tuyển dụng") || f.equals("recruitmentagency")) {
            profile.setRecruitmentAgency(val);
        } else if (f.contains("nơi sinh") || f.equals("birthplace")) {
            profile.setBirthPlace(val);
        } else if (f.contains("quê quán") || f.equals("hometown")) {
            profile.setHometown(val);
        } else if (f.contains("thường trú") || f.equals("permanentaddress")) {
            profile.setPermanentAddress(val);
        } else if (f.contains("nơi ở") || f.contains("hiện nay") || f.equals("currentaddress")) {
            profile.setCurrentAddress(val);
        } else if (f.contains("dân tộc") || f.equals("ethnicity")) {
            profile.setEthnicity(val);
        } else if (f.contains("tôn giáo") || f.equals("religion")) {
            profile.setReligion(val);
        } else if (f.contains("cccd") || f.contains("cmnd") || f.equals("identitynumber")) {
            profile.setIdentityNumber(val);
        } else if (f.contains("chuyên môn") || f.equals("highestqualification")) {
            profile.setHighestQualification(val);
        } else if (f.contains("chính trị") || f.equals("politicaltheory")) {
            profile.setPoliticalTheory(val);
        } else if (f.contains("quản lý nhà nước") || f.equals("statemanagementlevel")) {
            profile.setStateManagementLevel(val);
        } else if (f.contains("tin học") || f.equals("computerskill")) {
            profile.setComputerSkill(val);
        } else if (f.contains("ngoại ngữ") || f.equals("foreignlanguage")) {
            profile.setForeignLanguage(val);
        } else if (f.contains("sức khỏe") || f.equals("healthstatus")) {
            profile.setHealthStatus(val);
        } else if (f.contains("khen thưởng") || f.equals("rewards")) {
            profile.setRewards(val);
        } else if (f.contains("kỷ luật") || f.equals("discipline")) {
            profile.setDiscipline(val);
        }
    }
}
