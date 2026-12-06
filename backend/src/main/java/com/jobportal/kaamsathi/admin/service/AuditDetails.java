package com.jobportal.kaamsathi.admin.service;

import com.jobportal.kaamsathi.auth.service.UserService;
import com.jobportal.kaamsathi.company.service.CompanyService;
import com.jobportal.kaamsathi.job.service.JobModerationService;
import com.jobportal.kaamsathi.masterdata.service.CityService;
import com.jobportal.kaamsathi.masterdata.service.IndustryService;
import com.jobportal.kaamsathi.masterdata.service.JobCategoryService;
import com.jobportal.kaamsathi.masterdata.service.SkillService;
import com.jobportal.kaamsathi.payment.service.PaymentService;
import com.jobportal.kaamsathi.payment.service.PlanService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.lang.reflect.RecordComponent;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.UUID;
import java.util.function.Function;

/**
 * The audit log "Details" text (V29), e.g. "PENDING → VERIFIED", "Reason: fake GST", "Job slots 8 → 10".
 *
 * How: the interceptor takes a SNAPSHOT of the target (the module's normal reply DTO) before the action and
 * again after it; this class compares a FIXED list of safe fields. Request bodies are never read, so passwords,
 * tokens and OTPs can't end up here.
 */
@Component
public class AuditDetails {

    private static final Logger log = LoggerFactory.getLogger(AuditDetails.class);

    /** field → how a change reads. Order = order in the text. */
    private record Field(String name, Function<Object, String> show, String label, String unit) {
    }

    private static final List<Field> FIELDS = List.of(
            new Field("status", String::valueOf, "", ""),
            new Field("fullName", String::valueOf, "Name", ""),
            new Field("name", String::valueOf, "Name", ""),
            new Field("state", String::valueOf, "State", ""),
            new Field("priceRupees", v -> rupees(v), "Price", ""),
            new Field("durationDays", String::valueOf, "Duration", " days"),
            new Field("jobSlots", String::valueOf, "Job slots", ""),
            new Field("recruiterSeats", String::valueOf, "Recruiter seats", ""));

    private static final List<String> REASONS = List.of("rejectionReason", "statusReason", "blockedReason");

    private final UserService userService;
    private final CompanyService companyService;
    private final JobModerationService jobModerationService;
    private final PaymentService paymentService;
    private final PlanService planService;
    private final SkillService skillService;
    private final CityService cityService;
    private final IndustryService industryService;
    private final JobCategoryService jobCategoryService;

    public AuditDetails(UserService userService, CompanyService companyService,
                        JobModerationService jobModerationService, PaymentService paymentService,
                        PlanService planService, SkillService skillService, CityService cityService,
                        IndustryService industryService, JobCategoryService jobCategoryService) {
        this.userService = userService;
        this.companyService = companyService;
        this.jobModerationService = jobModerationService;
        this.paymentService = paymentService;
        this.planService = planService;
        this.skillService = skillService;
        this.cityService = cityService;
        this.industryService = industryService;
        this.jobCategoryService = jobCategoryService;
    }

    /** The target as its module shows it to an admin; null when unknown / gone / lookup failed. */
    public Object snapshot(String targetType, UUID id) {
        if (targetType == null || id == null) {
            return null;
        }
        try {
            return switch (targetType) {
                case "USER" -> userService.getById(id);
                case "COMPANY" -> companyService.getForAdmin(id);
                case "JOB" -> jobModerationService.get(id);
                case "PAYMENT" -> paymentService.getForAdmin(id);
                case "PLAN" -> planService.get(id);
                case "SKILL" -> skillService.get(id);
                case "CITY" -> cityService.get(id);
                case "INDUSTRY" -> industryService.get(id);
                case "JOB_CATEGORY" -> jobCategoryService.get(id);
                default -> null;
            };
        } catch (RuntimeException e) {
            log.debug("Audit snapshot not available for {} {}", targetType, id);
            return null;
        }
    }

    /**
     * before null = a create (lists the new item's main fields); after null = a delete (nothing to say).
     * Returns null when nothing worth showing changed.
     */
    public String describe(String targetType, Object before, Object after) {
        if (after == null) {
            return null;
        }
        List<String> parts = new ArrayList<>();
        for (Field f : FIELDS) {
            Object now = read(after, f.name());
            if (now == null) {
                continue;
            }
            if (before == null) {
                if (!f.name().equals("status")) {
                    parts.add(f.label() + " " + f.show().apply(now) + f.unit());          // create: "Price ₹2,499"
                }
            } else {
                Object was = read(before, f.name());
                if (was != null && !Objects.equals(was, now)) {
                    String change = f.show().apply(was) + " → " + f.show().apply(now) + f.unit();
                    parts.add(f.label().isEmpty() ? change : f.label() + " " + change);
                }
            }
        }
        if (before != null) {
            Object ownerWas = read(before, "ownerId");
            Object ownerNow = read(after, "ownerId");
            if (ownerWas != null && ownerNow != null && !ownerWas.equals(ownerNow)) {
                parts.add("Owner " + ownerEmail(before) + " → " + ownerEmail(after));
            }
        }
        if ("PAYMENT".equals(targetType)) {
            Object plan = read(after, "plan");
            Object amount = read(after, "amountRupees");
            if (plan != null && read(plan, "name") != null) {
                parts.add("Plan " + read(plan, "name") + (amount == null ? "" : " · " + rupees(amount)));
            }
            if (Boolean.TRUE.equals(read(after, "renewal"))) {
                parts.add("Renewal");
            }
        }
        for (String r : REASONS) {
            Object now = read(after, r);
            if (now != null && !now.toString().isBlank() && (before == null || !now.equals(read(before, r)))) {
                parts.add("Reason: " + now);
            }
        }
        return parts.isEmpty() ? null : String.join(" · ", parts);
    }

    // Indian grouping: 249900 → "₹2,49,900" (Java's en-IN number format groups in threes)
    static String rupees(Object value) {
        String digits = String.valueOf(((Number) value).longValue());
        if (digits.length() <= 3) {
            return "₹" + digits;
        }
        StringBuilder head = new StringBuilder(digits.substring(0, digits.length() - 3));
        for (int i = head.length() - 2; i > 0; i -= 2) {
            head.insert(i, ',');
        }
        return "₹" + head + "," + digits.substring(digits.length() - 3);
    }

    // company owner's email from the snapshot's `owner` card (admin replies carry it); unknown → "?"
    private static String ownerEmail(Object company) {
        Object owner = read(company, "owner");
        Object email = owner == null ? null : read(owner, "email");
        return email == null ? "?" : email.toString();
    }

    // value of a record component by name; not a record / no such component → null
    private static Object read(Object record, String component) {
        if (record == null || !record.getClass().isRecord()) {
            return null;
        }
        for (RecordComponent c : record.getClass().getRecordComponents()) {
            if (c.getName().equals(component)) {
                try {
                    return c.getAccessor().invoke(record);
                } catch (ReflectiveOperationException e) {
                    return null;
                }
            }
        }
        return null;
    }
}
