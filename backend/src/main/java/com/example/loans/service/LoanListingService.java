package com.example.loans.service;

import com.example.loans.dto.LoanDtos;
import com.example.loans.entity.Account;
import com.example.loans.entity.Loan;
import com.example.loans.entity.LoanListing;
import com.example.loans.enums.ListingStatus;
import com.example.loans.enums.ListingType;
import com.example.loans.mapper.LoanMapper;
import com.example.loans.repository.AccountRepository;
import com.example.loans.repository.LoanListingRepository;
import com.example.loans.repository.LoanRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Objects;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class LoanListingService {
    private final LoanListingRepository listings;
    private final AccountRepository accounts;
    private final LoanRepository loans;

    public LoanListingService(LoanListingRepository listings, AccountRepository accounts, LoanRepository loans) {
        this.listings = listings;
        this.accounts = accounts;
        this.loans = loans;
    }

    private Account account(long id) {
        return accounts.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found"));
    }

    @Transactional
    public LoanDtos.ListingView create(LoanDtos.CreateListing request, long userId) {
        Account creator = account(userId);
        BigDecimal amount = request.amount().setScale(2, RoundingMode.UNNECESSARY);
        BigDecimal interestRate = request.interestRate().setScale(2, RoundingMode.UNNECESSARY);
        LoanListing saved = listings.save(
                new LoanListing(creator, request.type(), amount, interestRate, request.purpose().trim()));
        return LoanMapper.listing(saved, userId);
    }

    @Transactional(readOnly = true)
    public LoanDtos.PageView<LoanDtos.ListingView> listOpen(int page, int size, ListingType type, long userId) {
        Pageable pageable = PageRequest.of(
                Math.max(0, page),
                Math.min(Math.max(1, size), 50),
                Sort.by("createdAt").descending());
        Page<LoanListing> result = (type == null)
                ? listings.findByStatusDetailed(ListingStatus.OPEN, pageable)
                : listings.findByStatusAndTypeDetailed(ListingStatus.OPEN, type, pageable);
        return LoanDtos.PageView.of(result.map(item -> LoanMapper.listing(item, userId)));
    }

    @Transactional
    public LoanDtos.LoanView accept(long listingId, long userId) {
        LoanListing listing = listings.findForUpdate(listingId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Listing not found"));
        if (listing.getStatus() != ListingStatus.OPEN) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Listing is no longer open");
        }
        if (Objects.equals(listing.getCreator().getId(), userId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot accept your own listing");
        }
        Account counterparty = account(userId);
        Account creator = listing.getCreator();

        Account lender = listing.getType() == ListingType.LEND_OFFER ? creator : counterparty;
        Account borrower = listing.getType() == ListingType.LEND_OFFER ? counterparty : creator;

        Loan created = loans.save(new Loan(
                lender,
                borrower,
                listing.getAmount(),
                listing.getInterestRate(),
                listing.getPurpose()));
        listing.markAccepted(created.getId());
        return LoanMapper.loan(created);
    }

    @Transactional
    public LoanDtos.ListingView cancel(long listingId, long userId) {
        LoanListing listing = listings.findForUpdate(listingId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Listing not found"));
        if (!Objects.equals(listing.getCreator().getId(), userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the creator can cancel this listing");
        }
        if (listing.getStatus() != ListingStatus.OPEN) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Listing is no longer open");
        }
        listing.cancel();
        return LoanMapper.listing(listing, userId);
    }
}
