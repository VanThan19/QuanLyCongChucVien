package com.vanthan.congvienchuc.service;

import java.sql.PreparedStatement;
import java.time.LocalDate;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.PreparedStatementCallback;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

/**
 * Sao lưu CSDL bằng lệnh BACKUP của SQL Server. File nằm trên máy chạy SQL Server.
 * Mỗi thứ trong tuần một file và ghi đè tuần trước, nên luôn giữ 7 bản gần nhất mà không đầy đĩa.
 * Không sao lưu thư mục tệp tải lên (uploads).
 */
@Slf4j
@Service
public class DatabaseBackupServiceImpl implements DatabaseBackupService {

    private final JdbcTemplate jdbcTemplate;
    private final boolean enabled;
    private final String directory;

    public DatabaseBackupServiceImpl(
            JdbcTemplate jdbcTemplate,
            @Value("${app.backup.enabled:true}") boolean enabled,
            @Value("${app.backup.dir:}") String directory) {
        this.jdbcTemplate = jdbcTemplate;
        this.enabled = enabled;
        this.directory = directory.trim();
    }

    @Scheduled(cron = "${app.backup.cron:0 0 2 * * *}")
    public void scheduledBackup() {
        if (!enabled) {
            return;
        }
        try {
            log.info("Đã sao lưu CSDL vào {}", backup(LocalDate.now().getDayOfWeek().name()));
        } catch (RuntimeException e) {
            log.error("Sao lưu CSDL thất bại", e);
        }
    }

    /** Bản sao lưu do quản trị viên bấm, không đè lên các bản định kỳ. */
    @Override
    public String backupNow() {
        return backup("thu_cong");
    }

    private String backup(String suffix) {
        String database = jdbcTemplate.queryForObject("SELECT DB_NAME()", String.class);
        String file = database + "_" + suffix + ".bak";
        // Không cấu hình thư mục thì SQL Server ghi vào thư mục sao lưu mặc định của nó
        String path = directory.isEmpty() ? file : directory.replaceAll("[\\\\/]+$", "") + "/" + file;
        jdbcTemplate.execute("BACKUP DATABASE ? TO DISK = ? WITH INIT, CHECKSUM",
                (PreparedStatementCallback<Void>) statement -> {
                    statement.setString(1, database);
                    statement.setString(2, path);
                    drain(statement);
                    return null;
                });
        return path;
    }

    /** BACKUP trả về nhiều thông báo, phải đọc hết thì lệnh mới chạy xong và lỗi mới được ném ra. */
    private static void drain(PreparedStatement statement) throws java.sql.SQLException {
        statement.execute();
        while (statement.getMoreResults() || statement.getUpdateCount() != -1) {
            // chỉ cần đọc qua
        }
    }
}
