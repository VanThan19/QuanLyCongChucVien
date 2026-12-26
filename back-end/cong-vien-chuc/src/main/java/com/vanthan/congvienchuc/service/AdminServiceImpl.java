package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.AdminDashboardStatsDTO;
import com.vanthan.congvienchuc.dto.request.CreateUnitRequest;
import com.vanthan.congvienchuc.dto.request.CreateUserRequest;
import com.vanthan.congvienchuc.dto.response.LinkableProfileDTO;
import com.vanthan.congvienchuc.dto.request.ResetPasswordRequest;
import com.vanthan.congvienchuc.dto.response.RoleDTO;
import com.vanthan.congvienchuc.dto.response.UnitDTO;
import com.vanthan.congvienchuc.dto.request.UpdateUnitRequest;
import com.vanthan.congvienchuc.dto.request.UpdateUserRequest;
import com.vanthan.congvienchuc.dto.response.UserSummaryDTO;
import com.vanthan.congvienchuc.entity.EmployeeProfile;
import com.vanthan.congvienchuc.entity.ProfileStatus;
import com.vanthan.congvienchuc.entity.Role;
import com.vanthan.congvienchuc.entity.Unit;
import com.vanthan.congvienchuc.entity.User;
import com.vanthan.congvienchuc.entity.UserEmployeeLink;
import com.vanthan.congvienchuc.exception.BadRequestException;
import com.vanthan.congvienchuc.exception.ResourceNotFoundException;
import com.vanthan.congvienchuc.repository.EmployeeProfileRepository;
import com.vanthan.congvienchuc.repository.RoleRepository;
import com.vanthan.congvienchuc.repository.UnitRepository;
import com.vanthan.congvienchuc.repository.UserEmployeeLinkRepository;
import com.vanthan.congvienchuc.repository.UserRepository;
import com.vanthan.congvienchuc.security.CustomUserDetails;
import com.vanthan.congvienchuc.security.EmployeeAccess;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AdminServiceImpl implements AdminService {

    /** Các vai trò làm việc theo đơn vị nên tài khoản bắt buộc phải có đơn vị. */
    private static final Set<String> UNIT_ROLES = Set.of("EMPLOYEE", "UNIT_MANAGER");
    private static final int LINKABLE_LIMIT = 10;

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final UnitRepository unitRepository;
    private final EmployeeProfileRepository employeeProfileRepository;
    private final UserEmployeeLinkRepository userEmployeeLinkRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmployeeAccess employeeAccess;
    private final AuditLogService auditLogService;

    @Override
    @Transactional(readOnly = true)
    public AdminDashboardStatsDTO getDashboardStats() {
        List<User> allUsers = userRepository.findAll();
        long totalUsers = allUsers.size();
        long activeUsers = allUsers.stream().filter(User::isActive).count();
        long lockedUsers = totalUsers - activeUsers;
        long totalUnits = unitRepository.count();
        long totalEmployees = employeeProfileRepository.count();

        Map<String, Long> roleDistribution = new HashMap<>();
        for (User u : allUsers) {
            for (Role r : u.getRoles()) {
                roleDistribution.merge(r.getRoleCode(), 1L, Long::sum);
            }
        }

        return AdminDashboardStatsDTO.builder()
                .totalUsers(totalUsers)
                .activeUsers(activeUsers)
                .lockedUsers(lockedUsers)
                .totalUnits(totalUnits)
                .totalEmployees(totalEmployees)
                .roleDistribution(roleDistribution)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public List<UserSummaryDTO> getUsers(String keyword, Integer unitId, String roleCode) {
        List<User> users = userRepository.findAll();
        Map<Integer, String> unitNameMap = unitRepository.findAll().stream()
                .collect(Collectors.toMap(Unit::getUnitId, Unit::getUnitName, (a, b) -> a));
        List<UserEmployeeLink> links = userEmployeeLinkRepository.findAll();
        Map<Integer, EmployeeProfile> profileById = employeeProfileRepository
                .findAllById(links.stream().map(UserEmployeeLink::getEmployeeId).toList()).stream()
                .collect(Collectors.toMap(EmployeeProfile::getEmployeeId, Function.identity()));
        Map<Integer, EmployeeProfile> profileByUser = new HashMap<>();
        links.forEach(link -> profileByUser.put(link.getUserId(), profileById.get(link.getEmployeeId())));

        return users.stream()
                .filter(u -> {
                    if (unitId != null && !unitId.equals(u.getUnitId())) {
                        return false;
                    }
                    if (roleCode != null && !roleCode.isBlank()) {
                        boolean matchRole = u.getRoles().stream()
                                .anyMatch(r -> r.getRoleCode().equalsIgnoreCase(roleCode.trim()));
                        if (!matchRole) return false;
                    }
                    if (keyword != null && !keyword.isBlank()) {
                        String kw = keyword.trim().toLowerCase();
                        boolean matchUsername = u.getUsername() != null && u.getUsername().toLowerCase().contains(kw);
                        boolean matchFullName = u.getFullName() != null && u.getFullName().toLowerCase().contains(kw);
                        boolean matchEmail = u.getEmail() != null && u.getEmail().toLowerCase().contains(kw);
                        return matchUsername || matchFullName || matchEmail;
                    }
                    return true;
                })
                .map(u -> toSummaryDTO(u, unitNameMap, profileByUser.get(u.getUserId())))
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public UserSummaryDTO getUserById(Integer userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng ID: " + userId));
        return toSummaryDTO(user);
    }

    @Override
    @Transactional
    public UserSummaryDTO createUser(CreateUserRequest request) {
        String username = request.getUsername().trim();
        if (userRepository.findByUsernameWithRoles(username).isPresent()) {
            throw new IllegalArgumentException("Tên đăng nhập '" + username + "' đã tồn tại!");
        }

        Set<Role> roles = findRoles(request.getRoleCodes());
        if (roles.isEmpty()) {
            roleRepository.findByRoleCode("EMPLOYEE").ifPresent(roles::add);
        }
        EmployeeProfile profile = profileToLink(request.getEmployeeId(), username, roles, null);

        Integer unitId = resolveUnitId(request.getUnitId(), roles, profile);
        if (hasRole(roles, UnitManagers.ROLE)) {
            requireNoOtherManager(unitId, null);
        }

        User user = User.builder()
                .username(username)
                .passwordHash(passwordEncoder.encode(request.getPassword().trim()))
                .fullName(request.getFullName().trim())
                .email(request.getEmail() != null ? request.getEmail().trim() : null)
                .phone(request.getPhone() != null ? request.getPhone().trim() : null)
                .unitId(unitId)
                .active(true)
                .mustChangePassword(true)
                .createdAt(LocalDateTime.now())
                .roles(roles)
                .build();

        user = userRepository.save(user);
        if (profile != null || hasRole(roles, "EMPLOYEE")) {
            profile = linkProfile(user, profile);
        }
        logAccount("CREATE", user, null, describe(user, profile));
        return toSummaryDTO(user);
    }

    @Override
    @Transactional
    public UserSummaryDTO updateUser(Integer userId, UpdateUserRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng ID: " + userId));

        Set<Role> requestedRoles = findRoles(request.getRoleCodes());
        Set<Role> roles = requestedRoles.isEmpty() ? user.getRoles() : requestedRoles;
        if (isCurrentUser(user) && (Boolean.FALSE.equals(request.getActive()) || !hasRole(roles, "ADMIN"))) {
            throw new BadRequestException("Bạn không thể tự khóa hoặc tự bỏ vai trò Quản trị hệ thống của tài khoản đang đăng nhập.");
        }

        Optional<UserEmployeeLink> link = userEmployeeLinkRepository.findByUserId(userId);
        EmployeeProfile linked = link.flatMap(l -> employeeProfileRepository.findActiveById(l.getEmployeeId())).orElse(null);
        String before = describe(user, linked);

        Integer chosenId = request.getEmployeeId();
        boolean needsLink = link.isEmpty()
                ? chosenId != null || hasRole(roles, "EMPLOYEE")
                : chosenId != null && !chosenId.equals(link.get().getEmployeeId());
        EmployeeProfile profile = needsLink ? profileToLink(chosenId, user.getUsername(), roles, userId) : linked;

        // Hồ sơ đã nối bị xóa thì không còn đơn vị để theo, giữ đơn vị cũ nếu admin không chọn
        Integer requestedUnitId = request.getUnitId();
        if (requestedUnitId == null && link.isPresent() && profile == null) {
            requestedUnitId = user.getUnitId();
        }
        Integer newUnitId = resolveUnitId(requestedUnitId, roles, profile);
        boolean willBeActive = request.getActive() != null ? request.getActive() : user.isActive();
        // Chỉ kiểm tra khi tài khoản mới trở thành trưởng của đơn vị này, để sửa thông tin khác không bị chặn
        boolean alreadyManager = user.isActive() && UnitManagers.isManager(user) && Objects.equals(user.getUnitId(), newUnitId);
        if (willBeActive && hasRole(roles, UnitManagers.ROLE) && !alreadyManager) {
            requireNoOtherManager(newUnitId, userId);
        }
        user.setUnitId(newUnitId);
        user.setFullName(request.getFullName().trim());
        user.setEmail(request.getEmail() != null ? request.getEmail().trim() : null);
        user.setPhone(request.getPhone() != null ? request.getPhone().trim() : null);
        if (request.getActive() != null) {
            user.setActive(request.getActive());
        }
        user.setRoles(roles);
        user.setUpdatedAt(LocalDateTime.now());

        user = userRepository.save(user);
        if (needsLink) {
            profile = linkProfile(user, profile);
        }
        String after = describe(user, profile);
        if (!before.equals(after)) {
            logAccount("UPDATE", user, before, after);
        }
        return toSummaryDTO(user);
    }

    private void requireNoOtherManager(Integer unitId, Integer userId) {
        UnitManagers.other(userRepository.findAll(), unitId, userId).ifPresent(other -> {
            throw new BadRequestException("Đơn vị này đã có Trưởng đơn vị là " + other.getFullName() + " ("
                    + other.getUsername() + "). Hãy gỡ vai trò hoặc khóa tài khoản đó trước.");
        });
    }

    private Set<Role> findRoles(List<String> roleCodes) {
        Set<Role> roles = new HashSet<>();
        if (roleCodes != null) {
            for (String code : roleCodes) {
                roleRepository.findByRoleCode(code).ifPresent(roles::add);
            }
        }
        return roles;
    }

    private boolean hasRole(Set<Role> roles, String roleCode) {
        return roles != null && roles.stream().anyMatch(role -> roleCode.equalsIgnoreCase(role.getRoleCode()));
    }

    /** Chỉ admin gọi được các chức năng này, nên chặn tự khóa mình là luôn còn ít nhất một admin hoạt động. */
    private boolean isCurrentUser(User user) {
        CustomUserDetails currentUser = employeeAccess.currentUserOrNull();
        return currentUser != null && Objects.equals(currentUser.getUser().getUserId(), user.getUserId());
    }

    /**
     * Hồ sơ sẽ nối với tài khoản: hồ sơ quản trị viên chọn, không chọn thì hồ sơ có mã cán bộ trùng tên đăng nhập.
     * Trả về null khi không có hồ sơ nào. Tài khoản chỉ có vai trò Cán bộ thì khi đó được lập một hồ sơ dự thảo,
     * còn người giữ thêm vai trò khác thường đã có hồ sơ nên phải chọn, để một người không thành hai hồ sơ.
     *
     * @param userId tài khoản đang sửa, null khi tạo mới
     */
    private EmployeeProfile profileToLink(Integer chosenId, String username, Set<Role> roles, Integer userId) {
        EmployeeProfile profile;
        if (chosenId != null) {
            profile = employeeProfileRepository.findActiveById(chosenId)
                    .orElseThrow(() -> new BadRequestException("Hồ sơ được chọn không tồn tại hoặc đã bị xóa."));
        } else if (hasRole(roles, "EMPLOYEE")) {
            profile = employeeProfileRepository.findByEmployeeCodeIgnoreCase(username).orElse(null);
        } else {
            return null;
        }

        if (profile == null) {
            if (roles.size() > 1) {
                throw new BadRequestException("Hãy chọn hồ sơ cán bộ của người này ở ô Hồ sơ cán bộ."
                        + " Người này chưa có hồ sơ thì Phòng TCCB lập hồ sơ trước.");
            }
            return null;
        }
        // Mã cán bộ là duy nhất, kể cả hồ sơ đã xóa mềm, nên không thể tạo thêm hồ sơ cùng mã
        if (profile.isDeleted()) {
            throw new BadRequestException("Mã cán bộ '" + profile.getEmployeeCode() + "' thuộc một hồ sơ đã xóa nên không gắn được với tài khoản này.");
        }
        boolean usedByOther = userEmployeeLinkRepository.findByEmployeeId(profile.getEmployeeId())
                .filter(link -> !Objects.equals(link.getUserId(), userId))
                .isPresent();
        if (usedByOther) {
            throw new BadRequestException("Hồ sơ có mã cán bộ '" + profile.getEmployeeCode() + "' đã gắn với một tài khoản khác.");
        }
        return profile;
    }

    /** Tài khoản có hồ sơ thì luôn cùng đơn vị với hồ sơ. Đổi đơn vị của cán bộ phải đi qua điều chuyển. */
    private Integer resolveUnitId(Integer requestedUnitId, Set<Role> roles, EmployeeProfile profile) {
        if (profile != null) {
            if (requestedUnitId == null || requestedUnitId.equals(profile.getUnitId())) {
                return profile.getUnitId();
            }
            String unitName = unitRepository.findById(profile.getUnitId())
                    .map(Unit::getUnitName)
                    .orElse("đơn vị #" + profile.getUnitId());
            throw new BadRequestException("Hồ sơ của cán bộ này đang thuộc " + unitName
                    + ". Hãy chọn đúng đơn vị đó. Muốn chuyển đơn vị thì Trưởng phòng TCCB dùng chức năng Điều chuyển.");
        }
        if (requestedUnitId == null) {
            if (UNIT_ROLES.stream().anyMatch(roleCode -> hasRole(roles, roleCode))) {
                throw new BadRequestException("Vui lòng chọn đơn vị. Tài khoản Cán bộ hoặc Trưởng đơn vị phải thuộc một đơn vị.");
            }
            return null;
        }
        if (!unitRepository.existsById(requestedUnitId)) {
            throw new BadRequestException("Đơn vị được chọn không tồn tại.");
        }
        return requestedUnitId;
    }

    /** Gắn tài khoản với hồ sơ có sẵn, chưa có thì lập một hồ sơ dự thảo. Tài khoản đang nối hồ sơ khác thì đổi sang hồ sơ này. */
    private EmployeeProfile linkProfile(User user, EmployeeProfile existing) {
        EmployeeProfile profile = existing != null ? existing : employeeProfileRepository.save(EmployeeProfile.builder()
                .employeeCode(user.getUsername())
                .birthName(user.getFullName())
                .unitId(user.getUnitId())
                .profileStatus(ProfileStatus.DRAFT)
                .createdAt(LocalDateTime.now())
                .deleted(false)
                .build());

        UserEmployeeLink link = userEmployeeLinkRepository.findByUserId(user.getUserId()).orElseGet(UserEmployeeLink::new);
        link.setUserId(user.getUserId());
        link.setEmployeeId(profile.getEmployeeId());
        link.setCreatedAt(LocalDateTime.now());
        userEmployeeLinkRepository.save(link);
        return profile;
    }

    @Override
    @Transactional
    public void resetPassword(Integer userId, ResetPasswordRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng ID: " + userId));
        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword().trim()));
        // Mật khẩu này admin biết, nên cán bộ phải đổi ngay lần đăng nhập tới
        user.setMustChangePassword(true);
        user.setUpdatedAt(LocalDateTime.now());
        userRepository.save(user);
        logAccount("RESET_PASSWORD", user, null, "Đặt lại mật khẩu tài khoản " + user.getUsername());
    }

    @Override
    @Transactional
    public void toggleUserStatus(Integer userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng ID: " + userId));
        if (isCurrentUser(user)) {
            throw new BadRequestException("Bạn không thể tự khóa tài khoản đang đăng nhập.");
        }
        if (!user.isActive() && UnitManagers.isManager(user)) {
            requireNoOtherManager(user.getUnitId(), userId);
        }
        user.setActive(!user.isActive());
        user.setUpdatedAt(LocalDateTime.now());
        userRepository.save(user);
        logAccount(user.isActive() ? "UNLOCK_ACCOUNT" : "LOCK_ACCOUNT", user, null,
                (user.isActive() ? "Mở khóa tài khoản " : "Khóa tài khoản ") + user.getUsername());
    }

    @Override
    @Transactional(readOnly = true)
    public List<UnitDTO> getAllUnits() {
        return unitRepository.findAll().stream().map(UnitMapper::toDto).toList();
    }

    @Override
    @Transactional
    public UnitDTO createUnit(CreateUnitRequest request) {
        Unit unit = Unit.builder()
                .unitCode(request.getUnitCode().trim())
                .unitName(request.getUnitName().trim())
                .description(request.getDescription())
                .isActive(true)
                .createdAt(LocalDateTime.now())
                .build();
        Unit saved = unitRepository.save(unit);
        logUnit("CREATE", saved, null);
        return UnitMapper.toDto(saved);
    }

    @Override
    @Transactional
    public UnitDTO updateUnit(Integer unitId, UpdateUnitRequest request) {
        Unit unit = unitRepository.findById(unitId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn vị ID: " + unitId));
        String before = describe(unit);
        unit.setUnitName(request.getUnitName().trim());
        unit.setDescription(request.getDescription());
        if (request.getIsActive() != null) {
            unit.setIsActive(request.getIsActive());
        }
        Unit saved = unitRepository.save(unit);
        if (!before.equals(describe(saved))) {
            logUnit("UPDATE", saved, before);
        }
        return UnitMapper.toDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<RoleDTO> getAllRoles() {
        return roleRepository.findAll().stream()
                .map(role -> RoleDTO.builder()
                        .roleId(role.getRoleId())
                        .roleCode(role.getRoleCode())
                        .roleName(role.getRoleName())
                        .description(role.getDescription())
                        .active(role.isActive())
                        .build())
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<LinkableProfileDTO> searchLinkableProfiles(String keyword) {
        String normalized = keyword == null ? "" : keyword.trim().toLowerCase();
        if (normalized.length() < 2) {
            return List.of();
        }
        Map<Integer, String> unitNames = unitNames();
        return employeeProfileRepository.searchUnlinked(normalized, PageRequest.of(0, LINKABLE_LIMIT)).stream()
                .map(profile -> LinkableProfileDTO.builder()
                        .employeeId(profile.getEmployeeId())
                        .employeeCode(profile.getEmployeeCode())
                        .birthName(profile.getBirthName())
                        .currentPosition(profile.getCurrentPosition())
                        .unitId(profile.getUnitId())
                        .unitName(unitNames.get(profile.getUnitId()))
                        .build())
                .toList();
    }

    private void logAccount(String action, User user, String before, String after) {
        auditLogService.logByCurrentUser(action, "User", String.valueOf(user.getUserId()), before, after);
    }

    private void logUnit(String action, Unit unit, String before) {
        auditLogService.logByCurrentUser(action, "Unit", String.valueOf(unit.getUnitId()), before, describe(unit));
    }

    /** Không ghi mật khẩu, kể cả bản đã băm. */
    private String describe(User user, EmployeeProfile profile) {
        String roleNames = user.getRoles() == null ? null
                : user.getRoles().stream().map(Role::getRoleName).sorted().collect(Collectors.joining(" + "));
        return AuditText.of(null, "tài khoản", user.getUsername(), "họ tên", user.getFullName(), "vai trò", roleNames,
                "đơn vị", user.getUnitId() == null ? null : unitNames().getOrDefault(user.getUnitId(), "#" + user.getUnitId()),
                "hồ sơ", profile == null ? null : profile.getEmployeeCode() + " " + profile.getBirthName(),
                "email", user.getEmail(), "điện thoại", user.getPhone(), "", user.isActive() ? "đang hoạt động" : "đã khóa");
    }

    private String describe(Unit unit) {
        return AuditText.of(null, "đơn vị", unit.getUnitCode(), "tên", unit.getUnitName(), "mô tả", unit.getDescription(),
                "", Boolean.FALSE.equals(unit.getIsActive()) ? "ngừng hoạt động" : "đang hoạt động");
    }

    private Map<Integer, String> unitNames() {
        return unitRepository.findAll().stream()
                .collect(Collectors.toMap(Unit::getUnitId, Unit::getUnitName, (a, b) -> a));
    }

    private UserSummaryDTO toSummaryDTO(User user) {
        EmployeeProfile profile = userEmployeeLinkRepository.findByUserId(user.getUserId())
                .flatMap(link -> employeeProfileRepository.findById(link.getEmployeeId()))
                .orElse(null);
        return toSummaryDTO(user, unitNames(), profile);
    }

    private UserSummaryDTO toSummaryDTO(User u, Map<Integer, String> unitNameMap, EmployeeProfile profile) {
        List<String> roleCodes = u.getRoles().stream().map(Role::getRoleCode).collect(Collectors.toList());
        List<String> roleNames = u.getRoles().stream().map(Role::getRoleName).collect(Collectors.toList());
        String unitName = u.getUnitId() != null ? unitNameMap.getOrDefault(u.getUnitId(), "Chưa phân đơn vị") : "Chưa phân đơn vị";

        return UserSummaryDTO.builder()
                .userId(u.getUserId())
                .employeeId(profile != null ? profile.getEmployeeId() : null)
                .employeeCode(profile != null ? profile.getEmployeeCode() : null)
                .employeeName(profile != null ? profile.getBirthName() : null)
                .username(u.getUsername())
                .fullName(u.getFullName())
                .email(u.getEmail())
                .phone(u.getPhone())
                .unitId(u.getUnitId())
                .unitName(unitName)
                .active(u.isActive())
                .mustChangePassword(u.isMustChangePassword())
                .lastLoginAt(u.getLastLoginAt())
                .createdAt(u.getCreatedAt())
                .roleCodes(roleCodes)
                .roleNames(roleNames)
                .build();
    }
}

