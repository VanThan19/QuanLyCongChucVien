package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.AppointmentDTO;
import com.vanthan.congvienchuc.dto.request.AppointmentDecisionRequest;
import java.util.List;

public interface AppointmentService {

    List<AppointmentDTO> list();

    void record(Integer employeeId, AppointmentDecisionRequest request);
}
