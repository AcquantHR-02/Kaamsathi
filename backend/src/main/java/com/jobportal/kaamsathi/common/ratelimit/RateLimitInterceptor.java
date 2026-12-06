package com.jobportal.kaamsathi.common.ratelimit;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import com.jobportal.kaamsathi.common.exception.ApiException;
import com.jobportal.kaamsathi.common.exception.ErrorCode;
import io.github.bucket4j.Bucket;
import io.github.bucket4j.ConsumptionProbe;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.server.PathContainer;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.util.pattern.PathPattern;
import org.springframework.web.util.pattern.PathPatternParser;

import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;

/**
 * Token bucket per (rule, caller): each caller starts with `limit` tokens, every call takes one, and tokens
 * come back smoothly over `window`. Empty bucket → 429 RATE_LIMITED + Retry-After.
 *
 * Runs AFTER Spring Security (it is an MVC interceptor), so USER rules can read the JWT subject.
 * Buckets live in memory (one app instance). Several instances later → move buckets to Redis
 * (Bucket4j has a Redis backend), nothing else changes.
 */
public class RateLimitInterceptor implements HandlerInterceptor {

    private static final Logger log = LoggerFactory.getLogger(RateLimitInterceptor.class);
    /** Safety cap per rule: an attacker with many IPs can't fill the memory. */
    private static final int MAX_KEYS_PER_RULE = 100_000;

    private final List<CompiledRule> rules;

    public RateLimitInterceptor(RateLimitProperties properties) {
        this.rules = properties.rules().stream().map(CompiledRule::new).toList();
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        PathContainer path = PathContainer.parsePath(request.getRequestURI());
        for (CompiledRule rule : rules) {
            if (!rule.matches(request.getMethod(), path)) {
                continue;
            }
            String caller = callerKey(rule.rule.key(), request);
            ConsumptionProbe probe = rule.buckets.get(caller, k -> rule.newBucket()).tryConsumeAndReturnRemaining(1);
            if (!probe.isConsumed()) {
                long seconds = Math.max(1, TimeUnit.NANOSECONDS.toSeconds(probe.getNanosToWaitForRefill()) + 1);
                log.warn("Rate limit '{}' hit by {} on {} {}", rule.rule.name(), caller,
                        request.getMethod(), request.getRequestURI());
                throw new ApiException(ErrorCode.RATE_LIMITED,
                        "Too many requests. Try again in " + seconds + " seconds",
                        Map.<String, Object>of("retryAfterSeconds", seconds));
            }
            // Lets a client slow down before it is stopped (common convention, not required).
            response.setHeader("X-RateLimit-Remaining", String.valueOf(probe.getRemainingTokens()));
        }
        return true;
    }

    /**
     * USER → JWT subject (user id); falls back to IP when nobody is signed in.
     * IP = request.getRemoteAddr(): with server.forward-headers-strategy=native Tomcat already replaced it with
     * the real client IP from X-Forwarded-For, but ONLY when the request came from a trusted (internal) proxy
     * such as the Next.js server on the same machine. A browser can't fake its IP this way.
     */
    private static String callerKey(RateLimitProperties.KeyBy keyBy, HttpServletRequest request) {
        if (keyBy == RateLimitProperties.KeyBy.USER) {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.isAuthenticated() && !(auth instanceof AnonymousAuthenticationToken)) {
                return "user:" + auth.getName();
            }
        }
        return "ip:" + request.getRemoteAddr();
    }

    /** A rule with its parsed path and its own bucket map. */
    private static final class CompiledRule {
        private final RateLimitProperties.Rule rule;
        private final PathPattern pattern;
        private final Cache<String, Bucket> buckets;

        private CompiledRule(RateLimitProperties.Rule rule) {
            this.rule = rule;
            this.pattern = PathPatternParser.defaultInstance.parse(rule.path());
            // A bucket unused for a whole window is full again anyway → safe to forget it.
            this.buckets = Caffeine.newBuilder()
                    .expireAfterAccess(rule.window())
                    .maximumSize(MAX_KEYS_PER_RULE)
                    .build();
        }

        private boolean matches(String method, PathContainer path) {
            return rule.method().matches(method) && pattern.matches(path);
        }

        private Bucket newBucket() {
            return Bucket.builder()
                    .addLimit(limit -> limit.capacity(rule.limit()).refillGreedy(rule.limit(), rule.window()))
                    .build();
        }
    }
}
