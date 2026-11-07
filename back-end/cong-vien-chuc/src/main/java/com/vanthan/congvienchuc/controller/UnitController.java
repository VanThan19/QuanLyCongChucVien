package com.vanthan.congvienchuc.controller;

import com.vanthan.congvienchuc.entity.Unit;
import com.vanthan.congvienchuc.repository.UnitRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/units")
@RequiredArgsConstructor
@Tag(name = "Đơn vị phòng ban", description = "Quản lý danh sách các cơ quan, đơn vị, khoa phòng")
public class UnitController {

    private final UnitRepository unitRepository;

    @GetMapping
    @Operation(summary = "Lấy danh sách các đơn vị phòng ban đang hoạt động")
    public ResponseEntity<List<Unit>> getAllUnits() {
        return ResponseEntity.ok(unitRepository.findByIsActiveTrueOrderByUnitIdAsc());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Lấy thông tin chi tiết một đơn vị")
    public ResponseEntity<Unit> getUnitById(@PathVariable Integer id) {
        return unitRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}
