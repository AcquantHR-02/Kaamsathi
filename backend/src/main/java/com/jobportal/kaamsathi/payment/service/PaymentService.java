package com.jobportal.kaamsathi.payment.service;

import com.jobportal.kaamsathi.file.dto.FileContent;
import com.jobportal.kaamsathi.auth.service.UserService;
import com.jobportal.kaamsathi.common.dto.PageResponse;
import com.jobportal.kaamsathi.common.exception.ApiException;
import com.jobportal.kaamsathi.common.exception.ErrorCode;
import com.jobportal.kaamsathi.common.util.IstDateRange;
import com.jobportal.kaamsathi.common.util.Paging;
import com.jobportal.kaamsathi.common.dto.NamedRef;
import com.jobportal.kaamsathi.auth.dto.UserBrief;
import com.jobportal.kaamsathi.payment.dto.PaymentPeriod;
import com.jobportal.kaamsathi.company.service.CompanyService;
import com.jobportal.kaamsathi.file.entity.FileKind;
import com.jobportal.kaamsathi.file.service.FileService;
import com.jobportal.kaamsathi.payment.dto.DailyRevenue;
import com.jobportal.kaamsathi.payment.dto.PaymentRequestResponse;
import com.jobportal.kaamsathi.payment.dto.SubmitPaymentRequest;
import com.jobportal.kaamsathi.payment.entity.PaymentRequest;
import com.jobportal.kaamsathi.payment.entity.PaymentStatus;
import com.jobportal.kaamsathi.payment.entity.Plan;
import com.jobportal.kaamsathi.payment.entity.Subscription;
import com.jobportal.kaamsathi.payment.repository.PaymentRequestRepository;
import com.jobportal.kaamsathi.payment.event.PaymentApproved;
import com.jobportal.kaamsathi.payment.event.PaymentRejected;
import com.jobportal.kaamsathi.payment.repository.SubscriptionRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Payments. Owner: send a (fake) payment for a plan + billing history.
 * Admin: queue of waiting payments, approve (→ subscription starts) or reject.
 */
@Service
public class PaymentService {

    private final PaymentRequestRepository paymentRequestRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final PlanService planService;
    private final PaymentProvider paymentProvider;      // interface → today ManualApprovalProvider
    private final CompanyService companyService;
    private final UserService userService;
    private final FileService fileService;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    public PaymentService(PaymentRequestRepository paymentRequestRepository,
                          SubscriptionRepository subscriptionRepository, PlanService planService,
                          PaymentProvider paymentProvider, CompanyService companyService,
                          UserService userService, FileService fileService,
                          ApplicationEventPublisher events, Clock clock) {
        this.events = events;
        this.paymentRequestRepository = paymentRequestRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.planService = planService;
        this.paymentProvider = paymentProvider;
        this.companyService = companyService;
        this.userService = userService;
        this.fileService = fileService;
        this.clock = clock;
    }

    /**
     * Owner says "I paid for this plan". Order = cheap checks first, file upload last
     * (so a rejected request doesn't leave a stray screenshot on disk).
     */
    @Transactional
    public PaymentRequestResponse submit(UUID ownerId, SubmitPaymentRequest request, MultipartFile screenshot) {
        UUID companyId = companyService.requireVerifiedCompany(ownerId);       // 409 no company / not verified
        Plan plan = planService.requireBuyable(request.planId());               // 404 unknown / hidden plan
        if (paymentRequestRepository.existsByCompanyIdAndStatus(companyId, PaymentStatus.PENDING_APPROVAL)) {
            throw new ApiException(ErrorCode.PAYMENT_ALREADY_PENDING);         // friendly check
        }

        UUID screenshotId = null;
        if (screenshot != null && !screenshot.isEmpty()) {                     // optional
            screenshotId = fileService.upload(ownerId, FileKind.PAYMENT_PROOF, screenshot).id(); // 413 / 415
        }

        String transactionId = request.transactionId().trim();
        int amount = plan.getPriceRupees();                                     // COPY the price now
        Instant now = clock.instant();
        PaymentRequest payment = new PaymentRequest(UUID.randomUUID(), companyId, plan.getId(),
                amount, transactionId, screenshotId, ownerId, now);

        // ask the provider (fake one always says PENDING_APPROVAL; a real gateway could decide now)
        PaymentStatus decision = paymentProvider.check(transactionId, amount);
        if (decision == PaymentStatus.REJECTED) {
            payment.reject(null, "Payment could not be verified", now);       // null reviewer = system
        } else if (decision == PaymentStatus.APPROVED) {
            payment.approve(null, now);
        }

        try {
            paymentRequestRepository.saveAndFlush(payment);                    // INSERT now → race fails inside try
        } catch (DataIntegrityViolationException e) {
            throw new ApiException(ErrorCode.PAYMENT_ALREADY_PENDING);         // DB UNIQUE pending_company_id
        }
        if (decision == PaymentStatus.APPROVED) {
            Subscription s = startSubscription(payment, plan, now);            // payment row exists now (FK)
            events.publishEvent(new PaymentApproved(payment.getId(), companyId, plan.getName(),
                    s.getStartsAt(), s.getEndsAt()));
        }
        return toResponses(List.of(payment), false).getFirst();
    }

    // owner's billing history, newest first
    @Transactional(readOnly = true)
    public PageResponse<PaymentRequestResponse> listMine(UUID ownerId, Integer page, Integer size) {
        UUID companyId = userService.getCompanyId(ownerId);
        if (companyId == null) {
            throw new ApiException(ErrorCode.COMPANY_REQUIRED);
        }
        Page<PaymentRequest> requests =
                paymentRequestRepository.findByCompanyIdOrderByCreatedAtDesc(companyId, Paging.of(page, size));
        return toPage(requests, false);              // owner never sees which admin reviewed
    }

    // ---- admin ----

    // dashboard numbers
    @Transactional(readOnly = true)
    public long countByStatus(PaymentStatus status) {
        return paymentRequestRepository.countByStatus(status);
    }

    @Transactional(readOnly = true)
    public long approvedRevenueRupees() {
        return paymentRequestRepository.sumApprovedRupees();
    }

    /** Admin dashboard trends: day → approved payments + rupees, by approval day, in [from, to); offset "+05:30". */
    @Transactional(readOnly = true)
    public Map<LocalDate, DailyRevenue> approvedPerDay(Instant from, Instant to, String offset) {
        Map<LocalDate, DailyRevenue> byDay = new HashMap<>();
        paymentRequestRepository.approvedPerDay(from, to, offset).forEach(row ->
                byDay.put(LocalDate.parse(row.getDay()), new DailyRevenue(row.getTotal(), row.getRupees())));
        return byDay;
    }

    // approval queue: oldest waiting first (first come, first served)
    @Transactional(readOnly = true)
    public List<PaymentRequestResponse> listPending() {
        return toResponses(
                paymentRequestRepository.findByStatusOrderByCreatedAtAsc(PaymentStatus.PENDING_APPROVAL), true);
    }

    @Transactional
    public PaymentRequestResponse approve(UUID adminId, UUID paymentId) {
        PaymentRequest payment = findPendingForUpdate(paymentId);                // 404 / 409, row locked
        Plan plan = planService.require(payment.getPlanId());                   // may be hidden by now: still OK
        Instant now = clock.instant();
        payment.approve(adminId, now);                                          // dirty checking → UPDATE
        Subscription subscription = startSubscription(payment, plan, now);
        events.publishEvent(new PaymentApproved(payment.getId(), payment.getCompanyId(), plan.getName(),
                subscription.getStartsAt(), subscription.getEndsAt()));
        return toResponses(List.of(payment), true).getFirst();
    }

    @Transactional
    public PaymentRequestResponse reject(UUID adminId, UUID paymentId, String reason) {
        PaymentRequest payment = findPendingForUpdate(paymentId);
        payment.reject(adminId, reason.trim(), clock.instant());
        Plan plan = planService.require(payment.getPlanId());
        events.publishEvent(new PaymentRejected(payment.getId(), payment.getCompanyId(), plan.getName(),
                payment.getRejectionReason()));
        return toResponses(List.of(payment), true).getFirst();
    }

    // ---- helpers ----

    private PageResponse<PaymentRequestResponse> toPage(Page<PaymentRequest> page, boolean withReviewer) {
        List<PaymentRequestResponse> items = toResponses(page.getContent(), withReviewer);
        return new PageResponse<>(items, page.getNumber(), page.getSize(), page.getTotalElements(),
                page.getTotalPages());
    }

    /**
     * Rows → replies with names, renewal flag, reviewer and plan period. A few batch queries per page
     * (companies, plans, subscriptions of approved rows, reviewers) + one "latest period" lookup per
     * company with a waiting payment (at most one waiting payment per company).
     */
    private List<PaymentRequestResponse> toResponses(List<PaymentRequest> rows, boolean withReviewer) {
        if (rows.isEmpty()) {
            return List.of();
        }
        Map<UUID, String> companyNames = companyService.namesByIds(
                rows.stream().map(PaymentRequest::getCompanyId).distinct().toList());
        Map<UUID, Plan> plans = planService.byIds(rows.stream().map(PaymentRequest::getPlanId).distinct().toList());
        List<UUID> approvedIds = rows.stream()
                .filter(r -> r.getStatus() == PaymentStatus.APPROVED).map(PaymentRequest::getId).toList();
        Map<UUID, Subscription> periods = approvedIds.isEmpty() ? Map.of()
                : subscriptionRepository.findByPaymentRequestIdIn(approvedIds).stream()
                        .collect(Collectors.toMap(Subscription::getPaymentRequestId, x -> x));
        List<UUID> reviewerIds = rows.stream().map(PaymentRequest::getReviewedBy)
                .filter(Objects::nonNull).distinct().toList();
        Map<UUID, UserBrief> reviewers = withReviewer && !reviewerIds.isEmpty()
                ? userService.briefsByIds(reviewerIds) : Map.of();
        Instant now = clock.instant();

        return rows.stream().map(r -> {
            Plan plan = plans.get(r.getPlanId());
            String planName = plan == null ? null : plan.getName();
            boolean renewal = false;
            PaymentPeriod period = null;
            if (r.getStatus() == PaymentStatus.APPROVED) {
                Subscription s = periods.get(r.getId());
                if (s != null) {
                    period = new PaymentPeriod(s.getStartsAt(), s.getEndsAt());
                    renewal = r.getReviewedAt() != null && s.getStartsAt().isAfter(r.getReviewedAt());
                }
            } else if (r.getStatus() == PaymentStatus.PENDING_APPROVAL && plan != null) {
                Instant start = nextPeriodStart(r.getCompanyId(), now);         // same rule as startSubscription
                renewal = start.isAfter(now);
                period = new PaymentPeriod(start, start.plus(Duration.ofDays(plan.getDurationDays())));
            }
            // null check first: Map.of() throws on get(null), and a waiting payment has no reviewer
            UserBrief reviewer = r.getReviewedBy() == null ? null : reviewers.get(r.getReviewedBy());
            NamedRef reviewedBy = reviewer == null ? null : new NamedRef(reviewer.id(),
                    reviewer.fullName() != null && !reviewer.fullName().isBlank() ? reviewer.fullName() : reviewer.email());
            return PaymentRequestResponse.from(r, planName, companyNames.get(r.getCompanyId()),
                    renewal, reviewedBy, period);
        }).toList();
    }

    // a new period starts when the company's LAST period ends (also a queued renewal), or now if none runs
    private Instant nextPeriodStart(UUID companyId, Instant now) {
        return subscriptionRepository.findLatest(companyId)
                .map(Subscription::getEndsAt)
                .filter(end -> end.isAfter(now))                                // ended already → start now
                .orElse(now);
    }

    // SELECT ... FOR UPDATE: a 2nd admin click waits here, then sees "already reviewed"
    private PaymentRequest findPendingForUpdate(UUID paymentId) {
        PaymentRequest payment = paymentRequestRepository.findForUpdateById(paymentId)
                .orElseThrow(() -> new ApiException(ErrorCode.PAYMENT_NOT_FOUND));
        if (!payment.isPending()) {
            throw new ApiException(ErrorCode.PAYMENT_NOT_PENDING);
        }
        return payment;
    }

    /**
     * New plan period. Renewal while a period is still running → the new one starts when the old one ends
     * (the owner never loses paid days). Limits are COPIED from the plan.
     */
    private Subscription startSubscription(PaymentRequest payment, Plan plan, Instant now) {
        Instant start = nextPeriodStart(payment.getCompanyId(), now);
        Instant end = start.plus(Duration.ofDays(plan.getDurationDays()));

        Subscription subscription = new Subscription(UUID.randomUUID(), payment.getCompanyId(), plan.getId(),
                payment.getId(), plan.getJobSlots(), plan.getRecruiterSeats(), start, end, now);
        try {
            subscriptionRepository.saveAndFlush(subscription);                  // INSERT now → race fails inside try
        } catch (DataIntegrityViolationException e) {
            throw new ApiException(ErrorCode.PAYMENT_NOT_PENDING);              // UNIQUE payment_request_id
        }
        return subscription;
    }

    // audit log label: "Sahyadri Softech · Growth · Rs 2499"; unknown id → null
    @Transactional(readOnly = true)
    public String auditLabel(UUID paymentId) {
        return paymentRequestRepository.findById(paymentId)
                .map(p -> companyService.namesByIds(List.of(p.getCompanyId())).get(p.getCompanyId())
                        + " · " + planService.namesByIds(List.of(p.getPlanId())).get(p.getPlanId())
                        + " · Rs " + p.getAmountRupees())
                .orElse(null);
    }

    // ---- admin: billing history + screenshot ----

    /**
     * Admin "Billing history": every payment, newest first. Filters optional (AND): status, company, plan,
     * sent in [start, end), q = company name OR transaction ID contains (case-insensitive).
     */
    @Transactional(readOnly = true)
    public PageResponse<PaymentRequestResponse> listAll(PaymentStatus status, UUID companyId, UUID planId,
                                                        IstDateRange sent, String q, Integer page, Integer size) {
        String text = (q == null || q.isBlank()) ? null : q.trim();
        List<UUID> nameIds = new ArrayList<>();
        nameIds.add(new UUID(0, 0));                    // never empty ("IN ()" is not valid SQL)
        if (text != null) {
            nameIds.addAll(companyService.idsByNameContaining(text));
        }
        Page<PaymentRequest> requests = paymentRequestRepository.search(status, companyId, planId,
                sent.start(), sent.end(), text, nameIds, Paging.of(page, size));
        return toPage(requests, true);
    }

    /** One payment as the admin sees it (renewal, reviewer, period); unknown → 404. */
    @Transactional(readOnly = true)
    public PaymentRequestResponse getForAdmin(UUID paymentId) {
        PaymentRequest payment = paymentRequestRepository.findById(paymentId)
                .orElseThrow(() -> new ApiException(ErrorCode.PAYMENT_NOT_FOUND));
        return toResponses(List.of(payment), true).getFirst();
    }

    /** The payment proof image / pdf the owner sent. Unknown payment → 404; none sent → 404 FILE_NOT_FOUND. */
    @Transactional(readOnly = true)
    public FileContent openScreenshot(UUID paymentId) {
        PaymentRequest payment = paymentRequestRepository.findById(paymentId)
                .orElseThrow(() -> new ApiException(ErrorCode.PAYMENT_NOT_FOUND));
        if (payment.getScreenshotFileId() == null) {
            throw new ApiException(ErrorCode.FILE_NOT_FOUND);
        }
        return fileService.open(payment.getScreenshotFileId());
    }
}
