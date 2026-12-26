package com.vanthan.congvienchuc.controller;

import com.vanthan.congvienchuc.dto.response.DisciplineAndRewardDTO;
import com.vanthan.congvienchuc.dto.request.SaveDisciplineAndRewardRequest;
import com.vanthan.congvienchuc.service.DisciplineAndRewardService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/discipline-rewards")
@RequiredArgsConstructor
@Validated
@Tag(name = "Quản lý Khen thưởng - Kỷ luật & Ràng buộc", description = "Lưu trữ quyết định khen thưởng, kỷ luật cán bộ, ràng buộc xếp loại thi đua và kéo dài thời hạn nâng lương")
public class DisciplineAndRewardController {

    private final DisciplineAndRewardService service;

    @GetMapping
    @PreAuthorize("hasAnyRole('HR_MANAGER', 'HR_OFFICER')")
    @Operation(summary = "Lấy toàn bộ danh sách khen thưởng hoặc kỷ luật (có thể lọc theo recordType=REWARD hoặc DISCIPLINE)")
    public ResponseEntity<List<DisciplineAndRewardDTO>> getAllRecords(
            @RequestParam(required = false) String recordType) {
        return ResponseEntity.ok(service.getAllRecords(recordType));
    }

    @GetMapping("/employee/{employeeId}")
    @PreAuthorize("@employeeAccess.canView(#employeeId)")
    @Operation(summary = "Lấy danh sách khen thưởng / kỷ luật của một cán bộ")
    public ResponseEntity<List<DisciplineAndRewardDTO>> getByEmployee(@PathVariable Integer employeeId) {
        return ResponseEntity.ok(service.getByEmployeeId(employeeId));
    }

    @GetMapping("/employee/{employeeId}/active-disciplines")
    @PreAuthorize("@employeeAccess.canView(#employeeId)")
    @Operation(summary = "Kiểm tra các kỷ luật còn đang thi hành / chưa hết hiệu lực của cán bộ")
    public ResponseEntity<List<DisciplineAndRewardDTO>> getActiveDisciplines(@PathVariable Integer employeeId) {
        return ResponseEntity.ok(service.getActiveDisciplines(employeeId));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('HR_MANAGER', 'HR_OFFICER', 'UNIT_MANAGER', 'EMPLOYEE')")
    @Operation(summary = "Xem chi tiết một quyết định khen thưởng hoặc kỷ luật")
    public ResponseEntity<DisciplineAndRewardDTO> getById(@PathVariable Integer id) {
        return ResponseEntity.ok(service.getById(id));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('HR_MANAGER', 'HR_OFFICER')")
    @Operation(summary = "Lập quyết định khen thưởng hoặc thi hành kỷ luật mới")
    public ResponseEntity<DisciplineAndRewardDTO> create(@Valid @RequestBody SaveDisciplineAndRewardRequest request) {
        return ResponseEntity.ok(service.save(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('HR_MANAGER', 'HR_OFFICER')")
    @Operation(summary = "Cập nhật quyết định khen thưởng hoặc kỷ luật")
    public ResponseEntity<DisciplineAndRewardDTO> update(
            @PathVariable Integer id,
            @Valid @RequestBody SaveDisciplineAndRewardRequest request) {
        return ResponseEntity.ok(service.update(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('HR_MANAGER', 'HR_OFFICER')")
    @Operation(summary = "Xóa bản ghi khen thưởng / kỷ luật")
    public ResponseEntity<Void> delete(@PathVariable Integer id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
