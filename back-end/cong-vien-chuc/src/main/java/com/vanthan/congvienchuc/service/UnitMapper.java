package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.UnitDTO;
import com.vanthan.congvienchuc.entity.Unit;

final class UnitMapper {

    private UnitMapper() {
    }

    static UnitDTO toDto(Unit unit) {
        return UnitDTO.builder()
                .unitId(unit.getUnitId())
                .unitCode(unit.getUnitCode())
                .unitName(unit.getUnitName())
                .description(unit.getDescription())
                .isActive(unit.getIsActive())
                .createdAt(unit.getCreatedAt())
                .build();
    }
}
