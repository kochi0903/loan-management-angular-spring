package com.example.loans.controller;

import com.example.loans.dto.LoanDtos;
import com.example.loans.enums.ListingType;
import com.example.loans.service.LoanListingService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/listings")
public class LoanListingController {
    private final LoanListingService service;

    public LoanListingController(LoanListingService service) {
        this.service = service;
    }

    private long userId(Jwt jwt) {
        try {
            return Long.parseLong(jwt.getSubject());
        } catch (NumberFormatException | NullPointerException ex) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid token subject");
        }
    }

    @GetMapping
    public LoanDtos.PageView<LoanDtos.ListingView> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) ListingType type,
            @AuthenticationPrincipal Jwt jwt) {
        return service.listOpen(page, size, type, userId(jwt));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public LoanDtos.ListingView create(
            @Valid @RequestBody LoanDtos.CreateListing request,
            @AuthenticationPrincipal Jwt jwt) {
        return service.create(request, userId(jwt));
    }

    @PostMapping("/{id}/accept")
    @ResponseStatus(HttpStatus.CREATED)
    public LoanDtos.LoanView accept(@PathVariable long id, @AuthenticationPrincipal Jwt jwt) {
        return service.accept(id, userId(jwt));
    }

    @PostMapping("/{id}/cancel")
    public LoanDtos.ListingView cancel(@PathVariable long id, @AuthenticationPrincipal Jwt jwt) {
        return service.cancel(id, userId(jwt));
    }
}
