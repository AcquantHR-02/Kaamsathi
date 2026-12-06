package com.jobportal.kaamsathi.payment.controller;

import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.format.annotation.DateTimeFormat;
import com.jobportal.kaamsathi.common.util.IstDateRange;
import java.time.LocalDate;
import org.springframework.http.ResponseEntity;
import org.springframework.http.MediaType;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ContentDisposition;
import org.springframework.http.CacheControl;
import org.springframework.core.io.Resource;
import com.jobportal.kaamsathi.payment.entity.PaymentStatus;
import com.jobportal.kaamsathi.file.dto.FileContent;
import com.jobportal.kaamsathi.common.dto.PageResponse;
import com.jobportal.kaamsathi.payment.dto.PaymentRequestResponse;
import com.jobportal.kaamsathi.payment.dto.RejectPaymentRequest;
import com.jobportal.kaamsathi.payment.service.PaymentService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.UUID;

/**
 * Admin approval queue for (fake) payments. Every method here is ADMIN only (class-level @PreAuthorize).
 */
@RestController
@RequestMapping("/api/admin/payments")
@PreAuthorize("hasRole('ADMIN')")
public class PaymentAdminController {

    private final PaymentService paymentService;

    public PaymentAdminController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    /** GET /api/admin/payments/pending → 200 + waiting payments, oldest first */
    @GetMapping("/pending")
    public List<PaymentRequestResponse> pending() {
        return paymentService.listPending();
    }

    /**
     * GET /api/admin/payments?status=&companyId=&planId=&from=&to=&q=&page=&size= → 200 page, newest first.
     * from / to = sent in that IST date range (both inclusive); q = company name or transaction ID contains.
     */
    @GetMapping
    public PageResponse<PaymentRequestResponse> list(@RequestParam(required = false) PaymentStatus status,
                                                     @RequestParam(required = false) UUID companyId,
                                                     @RequestParam(required = false) UUID planId,
                                                     @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                                     @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                                     @RequestParam(required = false) String q,
                                                     @RequestParam(required = false) Integer page,
                                                     @RequestParam(required = false) Integer size) {
        return paymentService.listAll(status, companyId, planId, IstDateRange.of(from, to), q, page, size);
    }

    /** GET /api/admin/payments/{id}/screenshot → the proof file inline (image or pdf). None → 404. */
    @GetMapping("/{id}/screenshot")
    public ResponseEntity<Resource> screenshot(@PathVariable UUID id) {
        FileContent proof = paymentService.openScreenshot(id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(proof.contentType()))
                .contentLength(proof.sizeBytes())
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.inline()
                        .filename(proof.originalName(), StandardCharsets.UTF_8).build().toString())
                .cacheControl(CacheControl.noStore())      // payment proof: never cached
                .body(proof.resource());
    }

    /** POST /api/admin/payments/{id}/approve → 200 (subscription starts) */
    @PostMapping("/{id}/approve")
    public PaymentRequestResponse approve(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return paymentService.approve(UUID.fromString(jwt.getSubject()), id);
    }

    /** POST /api/admin/payments/{id}/reject {reason} → 200 (owner may send a new request) */
    @PostMapping("/{id}/reject")
    public PaymentRequestResponse reject(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
                                         @Valid @RequestBody RejectPaymentRequest request) {
        return paymentService.reject(UUID.fromString(jwt.getSubject()), id, request.reason());
    }
}
