package com.vanthan.congvienchuc.security;

import java.util.Arrays;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

/**
 * JWT, không dùng session.
 * GET hồ sơ: mọi vai trò nghiệp vụ.
 * PUT hồ sơ: ADMIN, HR_MANAGER, HR_OFFICER, và EMPLOYEE khi employeeId thuộc tài khoản.
 * POST hồ sơ: ADMIN, HR_MANAGER, HR_OFFICER, và EMPLOYEE khi mã cán bộ trùng username.
 * Xóa hồ sơ: ADMIN, HR_MANAGER, HR_OFFICER.
 */
@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final RestSecurityHandlers restSecurityHandlers;

    @Value("${spring.web.cors.allowed-origins}")
    private String allowedOrigins;

    public SecurityConfig(
            JwtAuthenticationFilter jwtAuthenticationFilter,
            RestSecurityHandlers restSecurityHandlers) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
        this.restSecurityHandlers = restSecurityHandlers;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        return http
                .csrf(AbstractHttpConfigurer::disable)
                .cors(Customizer.withDefaults())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint(restSecurityHandlers)
                        .accessDeniedHandler(restSecurityHandlers))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/api/auth/login", "/error").permitAll()
                        .requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/employees").hasAnyRole(
                                "HR_MANAGER", "UNIT_MANAGER", "HR_OFFICER", "BOARD")
                        .requestMatchers(HttpMethod.GET, "/api/employees/**").hasAnyRole(
                                "HR_MANAGER", "UNIT_MANAGER", "HR_OFFICER", "EMPLOYEE", "BOARD")
                        .requestMatchers(HttpMethod.PUT, "/api/employees/**").hasAnyRole(
                                "HR_MANAGER", "UNIT_MANAGER", "HR_OFFICER", "EMPLOYEE")
                        .requestMatchers(HttpMethod.POST, "/api/employees/**").hasAnyRole(
                                "HR_MANAGER", "HR_OFFICER", "EMPLOYEE")
                        .requestMatchers(HttpMethod.DELETE, "/api/employees/*/portrait").hasAnyRole(
                                "HR_MANAGER", "HR_OFFICER", "EMPLOYEE")
                        .requestMatchers("/api/employees/**").hasAnyRole("HR_MANAGER", "HR_OFFICER")
                        .anyRequest().authenticated())
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class)
                .build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new HybridPasswordEncoder();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        List<String> origins = Arrays.stream(allowedOrigins.split(","))
                .map(String::trim)
                .filter(origin -> !origin.isEmpty())
                .toList();
        config.setAllowedOrigins(origins);
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }
}
