package com.vanthan.congvienchuc.controller;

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
import com.vanthan.congvienchuc.service.AdminService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import com.vanthan.congvienchuc.service.AuditLogService;
import com.vanthan.congvienchuc.service.DatabaseBackupService;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@Validated
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Quản trị hệ thống (Admin)", description = "Quản lý tài khoản, phân quyền, cơ cấu tổ chức đơn vị")
public class AdminController {

    private final AdminService adminService;
    private final DatabaseBackupService databaseBackupService;
    private final AuditLogService auditLogService;

    @PostMapping("/backup")
    @Operation(summary = "Sao lưu CSDL ngay")
    public ResponseEntity<Map<String, String>> backup() {
        String path = databaseBackupService.backupNow();
        auditLogService.logByCurrentUser("BACKUP", "Database", "0", null, "Sao lưu CSDL vào " + path);
        return ResponseEntity.ok(Map.of("path", path));
    }

    @GetMapping("/dashboard-stats")
    @Operation(summary = "Lấy các chỉ số KPI hạ tầng hệ thống")
    public ResponseEntity<AdminDashboardStatsDTO> getDashboardStats() {
        return ResponseEntity.ok(adminService.getDashboardStats());
    }

    @GetMapping("/users")
    @Operation(summary = "Lấy danh sách người dùng, lọc theo từ khóa, đơn vị và vai trò")
    public ResponseEntity<List<UserSummaryDTO>> getUsers(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Integer unitId,
            @RequestParam(required = false) String roleCode) {
        return ResponseEntity.ok(adminService.getUsers(keyword, unitId, roleCode));
    }

    @GetMapping("/users/{userId}")
    @Operation(summary = "Lấy chi tiết một người dùng")
    public ResponseEntity<UserSummaryDTO> getUserById(@PathVariable Integer userId) {
        return ResponseEntity.ok(adminService.getUserById(userId));
    }

    @PostMapping("/users")
    @Operation(summary = "Tạo mới tài khoản người dùng và gán vai trò")
    public ResponseEntity<UserSummaryDTO> createUser(@Valid @RequestBody CreateUserRequest request) {
        return ResponseEntity.ok(adminService.createUser(request));
    }

    @PutMapping("/users/{userId}")
    @Operation(summary = "Cập nhật thông tin và vai trò của tài khoản")
    public ResponseEntity<UserSummaryDTO> updateUser(
            @PathVariable Integer userId,
            @Valid @RequestBody UpdateUserRequest request) {
        return ResponseEntity.ok(adminService.updateUser(userId, request));
    }

    @PostMapping("/users/{userId}/reset-password")
    @Operation(summary = "Reset mật khẩu cho người dùng")
    public ResponseEntity<String> resetPassword(
            @PathVariable Integer userId,
            @Valid @RequestBody ResetPasswordRequest request) {
        adminService.resetPassword(userId, request);
        return ResponseEntity.ok("Reset mật khẩu thành công!");
    }

    @PostMapping("/users/{userId}/toggle-status")
    @Operation(summary = "Khóa hoặc mở khóa tài khoản người dùng")
    public ResponseEntity<String> toggleUserStatus(@PathVariable Integer userId) {
        adminService.toggleUserStatus(userId);
        return ResponseEntity.ok("Đã thay đổi trạng thái hoạt động của tài khoản thành công!");
    }

    @GetMapping("/linkable-profiles")
    @Operation(summary = "Tìm hồ sơ cán bộ chưa có tài khoản để nối, theo mã cán bộ hoặc họ tên")
    public ResponseEntity<List<LinkableProfileDTO>> searchLinkableProfiles(@RequestParam String keyword) {
        return ResponseEntity.ok(adminService.searchLinkableProfiles(keyword));
    }

    @GetMapping("/units")
    @Operation(summary = "Lấy danh sách tất cả các đơn vị phòng ban (kể cả đã ẩn)")
    public ResponseEntity<List<UnitDTO>> getAllUnits() {
        return ResponseEntity.ok(adminService.getAllUnits());
    }

    @PostMapping("/units")
    @Operation(summary = "Tạo mới một đơn vị / khoa phòng")
    public ResponseEntity<UnitDTO> createUnit(@Valid @RequestBody CreateUnitRequest request) {
        return ResponseEntity.ok(adminService.createUnit(request));
    }

    @PutMapping("/units/{unitId}")
    @Operation(summary = "Cập nhật thông tin đơn vị / khoa phòng")
    public ResponseEntity<UnitDTO> updateUnit(
            @PathVariable Integer unitId,
            @Valid @RequestBody UpdateUnitRequest request) {
        return ResponseEntity.ok(adminService.updateUnit(unitId, request));
    }

    @GetMapping("/roles")
    @Operation(summary = "Lấy danh mục các vai trò trong hệ thống")
    public ResponseEntity<List<RoleDTO>> getAllRoles() {
        return ResponseEntity.ok(adminService.getAllRoles());
    }
}

