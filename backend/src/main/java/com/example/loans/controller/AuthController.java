package com.example.loans.controller;

import com.example.loans.entity.Account;
import com.example.loans.enums.Role;
import com.example.loans.repository.AccountRepository;

import java.time.Instant;
import java.util.Locale;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
public class AuthController {
    private final AccountRepository accounts;
    private final PasswordEncoder passwords;
    private final JwtEncoder tokens;

    AuthController(AccountRepository accounts, PasswordEncoder passwords, JwtEncoder tokens) {
        this.accounts = accounts;
        this.passwords = passwords;
        this.tokens = tokens;
    }

    record Register(@NotBlank @Size(max = 100) String name, @NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Size(min = 8, max = 72) String password, @NotNull Role role) {
    }

    record Login(@NotBlank @Email @Size(max = 254) String email, @NotBlank @Size(max = 72) String password) {
    }

    record Profile(Long id, String name, String email, Role role) {
    }

    record Token(String token, Profile user) {
    }

    private String normalize(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private Profile profile(Account a) {
        return new Profile(a.getId(), a.getName(), a.getEmail(), a.getRole());
    }

    @PostMapping("/auth/register")
    @ResponseStatus(HttpStatus.CREATED)
    Profile register(@Valid @RequestBody Register request) {
        if (request.role() != Role.LENDER && request.role() != Role.BORROWER)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose lender or borrower");
        String email = normalize(request.email());
        if (accounts.findByEmail(email).isPresent())
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already registered");
        try {
            return profile(accounts.saveAndFlush(
                    new Account(request.name().trim(), email, passwords.encode(request.password()), request.role())));
        } catch (DataIntegrityViolationException e) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already registered");
        }
    }

    @PostMapping("/auth/login")
    Token login(@Valid @RequestBody Login request) {
        Account account = accounts.findByEmail(normalize(request.email()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        if (!passwords.matches(request.password(), account.getPasswordHash()))
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder().subject(account.getId().toString()).issuedAt(now)
                .expiresAt(now.plusSeconds(3600)).claim("role", account.getRole().name()).build();
        String token = tokens.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims))
                .getTokenValue();
        return new Token(token, profile(account));
    }

    @GetMapping("/me")
    Profile me(@AuthenticationPrincipal Jwt jwt) {
        try {
            return profile(accounts.findById(Long.parseLong(jwt.getSubject()))
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED)));
        } catch (NumberFormatException e) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
    }
}
