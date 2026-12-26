package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.ReminderDTO;
import java.util.List;

public interface ReminderService {

    List<ReminderDTO> getReminders();
}
