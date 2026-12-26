package com.vanthan.congvienchuc.service;

import com.vanthan.congvienchuc.dto.response.TrainingHistoryDTO;
import com.vanthan.congvienchuc.dto.request.TrainingHistoryRequest;
import java.util.List;

public interface TrainingHistoryService {

    /**
     * Lấy danh sách quá trình đào tạo của cán bộ.
     *
     * @param employeeId mã cán bộ
     * @return danh sách quá trình đào tạo
     */
    List<TrainingHistoryDTO> getByEmployeeId(Integer employeeId);

    /**
     * Thêm mới quá trình đào tạo cho cán bộ.
     *
     * @param employeeId mã cán bộ
     * @param request dữ liệu quá trình đào tạo cần thêm
     * @return thông tin quá trình đào tạo vừa tạo
     */
    TrainingHistoryDTO create(Integer employeeId, TrainingHistoryRequest request);

    /**
     * Cập nhật thông tin quá trình đào tạo theo ID.
     *
     * @param id mã bản ghi quá trình đào tạo
     * @param request dữ liệu cập nhật
     * @return thông tin quá trình đào tạo sau khi cập nhật
     */
    TrainingHistoryDTO update(Integer id, TrainingHistoryRequest request);

    /**
     * Xóa bản ghi quá trình đào tạo theo ID.
     *
     * @param id mã bản ghi quá trình đào tạo
     */
    void delete(Integer id);
}

