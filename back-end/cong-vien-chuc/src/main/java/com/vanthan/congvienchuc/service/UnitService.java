package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.UnitDTO;
import java.util.List;

public interface UnitService {

    List<UnitDTO> getAllActiveUnits();

    UnitDTO getUnitById(Integer id);
}
