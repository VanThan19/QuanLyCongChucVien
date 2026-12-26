package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.PayRiseWarningDTO;
import com.vanthan.congvienchuc.dto.SalaryHistoryDTO;
import com.vanthan.congvienchuc.dto.SaveSalaryHistoryRequest;
import java.util.List;

public interface SalaryHistoryService {

    List<SalaryHistoryDTO> getSalaryHistoriesByEmployeeId(Integer employeeId);

    SalaryHistoryDTO saveSalaryHistory(SaveSalaryHistoryRequest request);

    SalaryHistoryDTO updateSalaryHistory(Integer id, SaveSalaryHistoryRequest request);

    void deleteSalaryHistory(Integer id);

    List<PayRiseWarningDTO> getUpcomingPayRises(Integer withinMonths);

    /** Mốc nâng lương sắp tới, null khi hồ sơ chưa đủ dữ liệu để tính. */
    PayRiseForecast forecastPayRise(com.vanthan.congvienchuc.entity.EmployeeProfile employee);
}
