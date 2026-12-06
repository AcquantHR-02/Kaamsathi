package com.jobportal.kaamsathi.common.ratelimit;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Plugs RateLimitInterceptor into every /api/** call (rules decide which ones count).
 * app.rate-limit.enabled=false (local Postman runs) → nothing is registered.
 */
@Configuration
@EnableConfigurationProperties(RateLimitProperties.class)
public class RateLimitConfig implements WebMvcConfigurer {

    private static final Logger log = LoggerFactory.getLogger(RateLimitConfig.class);

    private final RateLimitProperties properties;

    public RateLimitConfig(RateLimitProperties properties) {
        this.properties = properties;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        if (!properties.enabled()) {
            log.warn("Rate limiting is OFF (app.rate-limit.enabled=false). Never run like this in production.");
            return;
        }
        registry.addInterceptor(new RateLimitInterceptor(properties)).addPathPatterns("/api/**");
        properties.rules().forEach(r -> log.info("Rate limit '{}': {} {} → {} per {} per {}",
                r.name(), r.method(), r.path(), r.limit(), r.window(), r.key()));
    }
}
