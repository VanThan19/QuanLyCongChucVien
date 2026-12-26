package com.vanthan.congvienchuc;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class CongVienChucApplication {

    public static void main(String[] args) {
        SpringApplication.run(CongVienChucApplication.class, args);
    }

}
