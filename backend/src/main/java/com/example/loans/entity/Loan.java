package com.example.loans.entity;

import com.example.loans.enums.LoanStatus;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "loans")
public class Loan {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "lender_id", nullable = false)
    private Account lender;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "borrower_id", nullable = false)
    private Account borrower;
    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal principal;
    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal remainingBalance;
    @Column(nullable = false, length = 500)
    private String purpose;
    @Enumerated(EnumType.STRING) @Column(nullable = false)
    private LoanStatus status = LoanStatus.ACTIVE;
    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();
    @OneToMany(mappedBy = "loan", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    private final List<Repayment> repayments = new ArrayList<>();

    protected Loan() { }
    public Loan(Account lender, Account borrower, BigDecimal principal, String purpose) {
        this.lender = lender; this.borrower = borrower; this.principal = principal;
        this.remainingBalance = principal; this.purpose = purpose;
    }
    public Long getId() { return id; }
    public Account getLender() { return lender; }
    public Account getBorrower() { return borrower; }
    public BigDecimal getPrincipal() { return principal; }
    public BigDecimal getRemainingBalance() { return remainingBalance; }
    public String getPurpose() { return purpose; }
    public LoanStatus getStatus() { return status; }
    public Instant getCreatedAt() { return createdAt; }
    public List<Repayment> getRepayments() { return repayments; }
    public void update(String purpose, LoanStatus status) { this.purpose = purpose; this.status = status; }
    public void apply(BigDecimal amount) {
        remainingBalance = remainingBalance.subtract(amount);
        if (remainingBalance.signum() == 0) status = LoanStatus.PAID;
    }
}
