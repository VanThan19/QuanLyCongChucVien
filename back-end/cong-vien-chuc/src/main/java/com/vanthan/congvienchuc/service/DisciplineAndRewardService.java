package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.DisciplineAndRewardDTO;
import com.vanthan.congvienchuc.dto.request.SaveDisciplineAndRewardRequest;
import java.util.List;

public interface DisciplineAndRewardService {

    List<DisciplineAndRewardDTO> getByEmployeeId(Integer employeeId);

    List<DisciplineAndRewardDTO> getAllRecords(String recordType);

    DisciplineAndRewardDTO getById(Integer recordId);

    DisciplineAndRewardDTO save(SaveDisciplineAndRewardRequest request);

    DisciplineAndRewardDTO update(Integer recordId, SaveDisciplineAndRewardRequest request);

    void delete(Integer recordId);

    List<DisciplineAndRewardDTO> getActiveDisciplines(Integer employeeId);
}
