package com.example.loans.controller;

import com.example.loans.dto.LoanDtos;
import com.example.loans.enums.Role;
import com.example.loans.repository.AccountRepository;
import java.util.List;
import java.util.Locale;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/accounts")
public class AccountController {
    private final AccountRepository accounts;

    public AccountController(AccountRepository accounts) {
        this.accounts = accounts;
    }

    @GetMapping("/borrowers")
    public List<LoanDtos.AccountSummary> searchBorrowers(
            @RequestParam(defaultValue = "") String q,
            @AuthenticationPrincipal Jwt jwt) {
        long userId;
        Role role;
        try {
            userId = Long.parseLong(jwt.getSubject());
            role = Role.valueOf(jwt.getClaimAsString("role"));
        } catch (IllegalArgumentException | NullPointerException ex) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid token claims");
        }
        if (role != Role.LENDER) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only lenders can search borrowers");
        }
        String normalizedQuery = q == null ? "" : q.trim().toLowerCase(Locale.ROOT);
        return accounts.searchByRole(Role.BORROWER, userId, normalizedQuery, PageRequest.of(0, 10)).stream()
                .map(a -> new LoanDtos.AccountSummary(a.getId(), a.getName(), a.getEmail(), a.getRole()))
                .toList();
    }
}
