package com.example.loans.entity;

import com.example.loans.enums.ListingStatus;
import com.example.loans.enums.ListingType;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;

@Entity
@Table(name = "loan_listings")
public class LoanListing {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "creator_id", nullable = false)
    private Account creator;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private ListingType type;

    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal interestRate;

    @Column(nullable = false, length = 500)
    private String purpose;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private ListingStatus status = ListingStatus.OPEN;

    @Column(name = "created_loan_id")
    private Long createdLoanId;

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Version
    @Column(nullable = false)
    private Long version = 0L;

    protected LoanListing() {
    }

    public LoanListing(Account creator, ListingType type, BigDecimal amount, BigDecimal interestRate, String purpose) {
        this.creator = creator;
        this.type = type;
        this.amount = amount.setScale(2, RoundingMode.UNNECESSARY);
        this.interestRate = (interestRate == null ? BigDecimal.ZERO : interestRate).setScale(2, RoundingMode.HALF_UP);
        this.purpose = purpose;
    }

    public Long getId() { return id; }
    public Account getCreator() { return creator; }
    public ListingType getType() { return type; }
    public BigDecimal getAmount() { return amount; }
    public BigDecimal getInterestRate() { return interestRate; }
    public String getPurpose() { return purpose; }
    public ListingStatus getStatus() { return status; }
    public Long getCreatedLoanId() { return createdLoanId; }
    public Instant getCreatedAt() { return createdAt; }

    public void markAccepted(Long loanId) {
        this.status = ListingStatus.ACCEPTED;
        this.createdLoanId = loanId;
    }

    public void cancel() {
        this.status = ListingStatus.CANCELLED;
    }
}
