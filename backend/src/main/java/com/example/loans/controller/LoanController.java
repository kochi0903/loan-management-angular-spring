package com.example.loans.controller;

import com.example.loans.dto.LoanDtos;
import com.example.loans.enums.LoanStatus;
import com.example.loans.enums.Role;
import com.example.loans.service.LoanService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/loans")
public class LoanController {
    private final LoanService service;

    public LoanController(LoanService service) {
        this.service = service;
    }

    private long id(Jwt jwt) {
        try {
            return Long.parseLong(jwt.getSubject());
        } catch (NumberFormatException | NullPointerException ex) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid token subject");
        }
    }

    private Role role(Jwt jwt) {
        try {
            return Role.valueOf(jwt.getClaimAsString("role"));
        } catch (IllegalArgumentException | NullPointerException ex) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid token role");
        }
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public LoanDtos.LoanView create(@Valid @RequestBody LoanDtos.Create request,
            @AuthenticationPrincipal Jwt jwt) {
        return service.create(request, id(jwt), role(jwt));
    }

    @GetMapping
    public LoanDtos.PageView<LoanDtos.LoanView> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "createdAt") String sort,
            @RequestParam(required = false) LoanStatus status,
            @AuthenticationPrincipal Jwt jwt) {
        return service.list(page, size, sort, status, id(jwt));
    }

    @GetMapping("/{id}")
    public LoanDtos.LoanView get(@PathVariable long id, @AuthenticationPrincipal Jwt jwt) {
        return service.get(id, id(jwt));
    }

    @GetMapping("/{id}/repayments")
    public List<LoanDtos.RepaymentView> repayments(@PathVariable long id, @AuthenticationPrincipal Jwt jwt) {
        return service.repayments(id, id(jwt));
    }

    @PostMapping("/{id}/repayments")
    @ResponseStatus(HttpStatus.CREATED)
    public LoanDtos.RepaymentView request(@PathVariable long id,
            @Valid @RequestBody LoanDtos.RepaymentRequest request, @AuthenticationPrincipal Jwt jwt) {
        return service.requestRepayment(id, request, id(jwt), role(jwt));
    }

    @PostMapping("/{id}/repayments/{repaymentId}/confirm")
    public LoanDtos.RepaymentView confirm(@PathVariable long id, @PathVariable long repaymentId,
            @AuthenticationPrincipal Jwt jwt) {
        return service.confirmRepayment(id, repaymentId, id(jwt), role(jwt));
    }

    @PostMapping("/{id}/repayments/{repaymentId}/reject")
    public LoanDtos.RepaymentView reject(@PathVariable long id, @PathVariable long repaymentId,
            @AuthenticationPrincipal Jwt jwt) {
        return service.rejectRepayment(id, repaymentId, id(jwt), role(jwt));
    }
}
