package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.UnitDTO;
import com.vanthan.congvienchuc.entity.Unit;
import com.vanthan.congvienchuc.exception.ResourceNotFoundException;
import com.vanthan.congvienchuc.repository.UnitRepository;
import java.util.List;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UnitServiceImpl implements UnitService {

    private final UnitRepository unitRepository;

    @Override
    @Transactional(readOnly = true)
    public List<UnitDTO> getAllActiveUnits() {
        return unitRepository.findByIsActiveTrueOrderByUnitIdAsc().stream()
                .map(UnitMapper::toDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public UnitDTO getUnitById(Integer id) {
        Unit unit = unitRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn vị với ID: " + id));
        return UnitMapper.toDto(unit);
    }
}
