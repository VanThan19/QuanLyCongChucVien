package com.vanthan.congvienchuc.controller;

import com.vanthan.congvienchuc.dto.response.TrainingHistoryDTO;
import com.vanthan.congvienchuc.dto.request.TrainingHistoryRequest;
import com.vanthan.congvienchuc.service.TrainingHistoryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import java.net.URI;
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
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequiredArgsConstructor
@Validated
@Tag(name = "Quá trình đào tạo", description = "Quản lý thông tin quá trình đào tạo, bồi dưỡng của cán bộ")
public class TrainingHistoryController {

    private final TrainingHistoryService trainingHistoryService;

    @GetMapping("/api/employees/{employeeId}/training-histories")
    @PreAuthorize("@employeeAccess.canView(#employeeId)")
    @Operation(summary = "Lấy danh sách quá trình đào tạo của cán bộ")
    public ResponseEntity<List<TrainingHistoryDTO>> getByEmployeeId(
            @PathVariable @Positive(message = "Mã cán bộ phải lớn hơn 0") Integer employeeId) {
        return ResponseEntity.ok(trainingHistoryService.getByEmployeeId(employeeId));
    }

    @PostMapping("/api/employees/{employeeId}/training-histories")
    @PreAuthorize("@employeeAccess.canUpdate(#employeeId)")
    @Operation(summary = "Thêm mới quá trình đào tạo cho cán bộ")
    public ResponseEntity<TrainingHistoryDTO> create(
            @PathVariable @Positive(message = "Mã cán bộ phải lớn hơn 0") Integer employeeId,
            @Valid @RequestBody TrainingHistoryRequest request) {
        TrainingHistoryDTO created = trainingHistoryService.create(employeeId, request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(created.getTrainingId())
                .toUri();
        return ResponseEntity.created(location).body(created);
    }

    @PutMapping("/api/training-histories/{id}")
    @Operation(summary = "Cập nhật quá trình đào tạo theo ID")
    public ResponseEntity<TrainingHistoryDTO> update(
            @PathVariable @Positive(message = "ID quá trình đào tạo phải lớn hơn 0") Integer id,
            @Valid @RequestBody TrainingHistoryRequest request) {
        return ResponseEntity.ok(trainingHistoryService.update(id, request));
    }

    @DeleteMapping("/api/training-histories/{id}")
    @Operation(summary = "Xóa quá trình đào tạo theo ID")
    public ResponseEntity<Void> delete(
            @PathVariable @Positive(message = "ID quá trình đào tạo phải lớn hơn 0") Integer id) {
        trainingHistoryService.delete(id);
        return ResponseEntity.noContent().build();
    }
}

