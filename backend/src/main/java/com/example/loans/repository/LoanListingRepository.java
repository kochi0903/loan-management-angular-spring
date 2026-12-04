package com.example.loans.repository;

import com.example.loans.entity.LoanListing;
import com.example.loans.enums.ListingStatus;
import com.example.loans.enums.ListingType;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LoanListingRepository extends JpaRepository<LoanListing, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select l from LoanListing l join fetch l.creator where l.id = :id")
    Optional<LoanListing> findForUpdate(@Param("id") Long id);

    @Query(
            value = "select l from LoanListing l join fetch l.creator where l.status = :status",
            countQuery = "select count(l) from LoanListing l where l.status = :status")
    Page<LoanListing> findByStatusDetailed(@Param("status") ListingStatus status, Pageable pageable);

    @Query(
            value = "select l from LoanListing l join fetch l.creator where l.status = :status and l.type = :type",
            countQuery = "select count(l) from LoanListing l where l.status = :status and l.type = :type")
    Page<LoanListing> findByStatusAndTypeDetailed(
            @Param("status") ListingStatus status,
            @Param("type") ListingType type,
            Pageable pageable);
}
