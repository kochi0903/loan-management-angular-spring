package com.example.loans;

import com.example.loans.entity.Account;
import com.example.loans.enums.Role;
import com.example.loans.repository.AccountRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import org.assertj.core.api.Assertions;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
    "APP_JWT_SECRET=01234567890123456789012345678901",
    "spring.datasource.url=jdbc:h2:mem:marketplace-test;DB_CLOSE_DELAY=-1"
})
@AutoConfigureMockMvc
class MarketplaceIntegrationTest {
    @Autowired MockMvc mvc;
    @Autowired AccountRepository accounts;
    @Autowired ObjectMapper json;

    @Test
    void borrowerSearchAndMarketplaceFlowsWithEdgeCases() throws Exception {
        Account lender = accounts.save(new Account("Lena Lender", "lena@market.test", "hash", Role.LENDER));
        Account borrower1 = accounts.save(new Account("Alice Borrower", "alice@market.test", "hash", Role.BORROWER));
        Account borrower2 = accounts.save(new Account("Bob Borrower", "bob@market.test", "hash", Role.BORROWER));

        var lenderJwt = SecurityMockMvcRequestPostProcessors.jwt()
                .jwt(j -> j.subject(lender.getId().toString()).claim("role", "LENDER"));
        var borrower1Jwt = SecurityMockMvcRequestPostProcessors.jwt()
                .jwt(j -> j.subject(borrower1.getId().toString()).claim("role", "BORROWER"));
        var borrower2Jwt = SecurityMockMvcRequestPostProcessors.jwt()
                .jwt(j -> j.subject(borrower2.getId().toString()).claim("role", "BORROWER"));

        // 1. Borrower search: lender can search, borrower is forbidden
        mvc.perform(get("/api/accounts/borrowers?q=ali").with(lenderJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].email").value("alice@market.test"));
        mvc.perform(get("/api/accounts/borrowers?q=lena").with(lenderJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
        mvc.perform(get("/api/accounts/borrowers?q=ali").with(borrower1Jwt))
                .andExpect(status().isForbidden());

        // 2. Lender posts BORROW_REQUEST (lender wants money) with 10% interest
        String reqJson = mvc.perform(post("/api/listings").with(lenderJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"BORROW_REQUEST\",\"amount\":1000.00,\"interestRate\":10.00,\"purpose\":\"Working capital\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.totalPayable").value(1100.00))
                .andReturn().getResponse().getContentAsString();
        long reqId = json.readTree(reqJson).get("id").asLong();

        // Self-accept is rejected
        mvc.perform(post("/api/listings/{id}/accept", reqId).with(lenderJwt))
                .andExpect(status().isBadRequest());

        // Non-creator cannot cancel
        mvc.perform(post("/api/listings/{id}/cancel", reqId).with(borrower1Jwt))
                .andExpect(status().isForbidden());

        // Concurrent accept: one succeeds (201), one gets 409 Conflict
        var executor = Executors.newFixedThreadPool(2);
        try {
            var latch = new CountDownLatch(1);
            Callable<Integer> acceptAsB1 = () -> {
                latch.await();
                return mvc.perform(post("/api/listings/{id}/accept", reqId).with(borrower1Jwt))
                        .andReturn().getResponse().getStatus();
            };
            Callable<Integer> acceptAsB2 = () -> {
                latch.await();
                return mvc.perform(post("/api/listings/{id}/accept", reqId).with(borrower2Jwt))
                        .andReturn().getResponse().getStatus();
            };
            var f1 = executor.submit(acceptAsB1);
            var f2 = executor.submit(acceptAsB2);
            latch.countDown();
            Assertions.assertThat(List.of(f1.get(), f2.get())).containsExactlyInAnyOrder(201, 409);
        } finally {
            executor.shutdownNow();
        }

        // Cancelling an already accepted listing fails with 409
        mvc.perform(post("/api/listings/{id}/cancel", reqId).with(lenderJwt))
                .andExpect(status().isConflict());

        // 3. Borrower posts LEND_OFFER (borrower has money to lend with 5% interest)
        String offerJson = mvc.perform(post("/api/listings").with(borrower1Jwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"LEND_OFFER\",\"amount\":200.00,\"interestRate\":5.00,\"purpose\":\"Short-term offer\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.totalPayable").value(210.00))
                .andReturn().getResponse().getContentAsString();
        long offerId = json.readTree(offerJson).get("id").asLong();

        // Lender accepts borrower's LEND_OFFER -> borrower1 becomes loan.lender, lender becomes loan.borrower
        String loanJson = mvc.perform(post("/api/listings/{id}/accept", offerId).with(lenderJwt))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.lenderId").value(borrower1.getId()))
                .andExpect(jsonPath("$.borrowerId").value(lender.getId()))
                .andExpect(jsonPath("$.remainingBalance").value(210.00))
                .andReturn().getResponse().getContentAsString();
        long loanId = json.readTree(loanJson).get("id").asLong();

        // Loan's borrower (Lena) submits full repayment of 210.00 and loan's lender (Alice) confirms it
        String repJson = mvc.perform(post("/api/loans/{id}/repayments", loanId).with(lenderJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"amount\":210.00,\"reference\":\"Bank pay\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        JsonNode repNode = json.readTree(repJson);

        mvc.perform(post("/api/loans/{id}/repayments/{repId}/confirm", loanId, repNode.get("id").asLong())
                        .with(borrower1Jwt))
                .andExpect(status().isOk());

        mvc.perform(get("/api/loans/{id}", loanId).with(lenderJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.remainingBalance").value(0))
                .andExpect(jsonPath("$.status").value("PAID"));
    }
}
