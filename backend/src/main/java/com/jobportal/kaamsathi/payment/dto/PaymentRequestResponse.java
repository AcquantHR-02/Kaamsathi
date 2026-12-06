package com.jobportal.kaamsathi.payment.dto;

import com.jobportal.kaamsathi.common.dto.NamedRef;
import com.jobportal.kaamsathi.payment.entity.PaymentRequest;
import com.jobportal.kaamsathi.payment.entity.PaymentStatus;

import java.time.Instant;
import java.util.UUID;

/**
 * One payment request as the API shows it (owner's billing history, admin queue).
 * plan / company = {id, name} so the screen can print "Pro" / "TechNova Labs" without another call.
 * companyId is kept (older frontend code reads it).
 */
public record PaymentRequestResponse(
        UUID id,
        UUID companyId,
        NamedRef company,
        NamedRef plan,
        int amountRupees,
        String transactionId,
        UUID screenshotFileId,      // null = no screenshot sent
        boolean hasScreenshot,      // admin: show the "View screenshot" button
        PaymentStatus status,
        String rejectionReason,     // only when REJECTED
        Instant createdAt,
        Instant reviewedAt,         // null while PENDING_APPROVAL
        boolean renewal,            // pending: a paid period still runs (new one queues after it);
                                    // approved: its period started later because an earlier one was running
        NamedRef reviewedBy,        // admin who approved / rejected {id, fullName ?? email}; null = pending, system,
                                    // or the owner's own billing history
        PaymentPeriod period        // approved: the subscription made from it; pending: what approving NOW would give;
                                    // rejected → null
) {

    /** Base fields only (no renewal / reviewer / period). */
    public static PaymentRequestResponse from(PaymentRequest request, String planName, String companyName) {
        return from(request, planName, companyName, false, null, null);
    }

    public static PaymentRequestResponse from(PaymentRequest request, String planName, String companyName,
                                              boolean renewal, NamedRef reviewedBy, PaymentPeriod period) {
        return new PaymentRequestResponse(
                request.getId(),
                request.getCompanyId(),
                new NamedRef(request.getCompanyId(), companyName),
                new NamedRef(request.getPlanId(), planName),
                request.getAmountRupees(),
                request.getTransactionId(),
                request.getScreenshotFileId(),
                request.getScreenshotFileId() != null,
                request.getStatus(),
                request.getRejectionReason(),
                request.getCreatedAt(),
                request.getReviewedAt(),
                renewal,
                reviewedBy,
                period
        );
    }
}
