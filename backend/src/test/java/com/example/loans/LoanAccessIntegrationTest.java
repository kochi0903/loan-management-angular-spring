package com.example.loans;

import com.example.loans.entity.Account;
import com.example.loans.enums.Role;
import com.example.loans.repository.AccountRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {"APP_JWT_SECRET=01234567890123456789012345678901", "spring.datasource.url=jdbc:h2:mem:loan-access;DB_CLOSE_DELAY=-1"})
@AutoConfigureMockMvc
class LoanAccessIntegrationTest {
    @Autowired MockMvc mvc;
    @Autowired AccountRepository accounts;

    @Test void creationAndOwnershipAreEnforced() throws Exception {
        Account lender = accounts.save(new Account("Lender", "lender@test.example", "hash", Role.LENDER));
        Account borrower = accounts.save(new Account("Borrower", "borrower@test.example", "hash", Role.BORROWER));
        Account outsider = accounts.save(new Account("Outsider", "other@test.example", "hash", Role.BORROWER));
        String body = "{\"borrowerEmail\":\"BORROWER@test.example\",\"principal\":1000.00,\"purpose\":\"Loan\"}";
        var lenderJwt = SecurityMockMvcRequestPostProcessors.jwt().jwt(j -> j.subject(lender.getId().toString()).claim("role", "LENDER"));
        var borrowerJwt = SecurityMockMvcRequestPostProcessors.jwt().jwt(j -> j.subject(borrower.getId().toString()).claim("role", "BORROWER"));
        var outsiderJwt = SecurityMockMvcRequestPostProcessors.jwt().jwt(j -> j.subject(outsider.getId().toString()).claim("role", "BORROWER"));
        mvc.perform(post("/api/loans").with(borrowerJwt).contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().isForbidden());
        String created = mvc.perform(post("/api/loans").with(lenderJwt).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.remainingBalance").value(1000.00))
                .andReturn().getResponse().getContentAsString();
        long id = new com.fasterxml.jackson.databind.ObjectMapper().readTree(created).get("id").asLong();
        mvc.perform(get("/api/loans/{id}", id).with(borrowerJwt)).andExpect(status().isOk()).andExpect(jsonPath("$.confirmedAmount").value(0));
        mvc.perform(get("/api/loans/{id}", id).with(outsiderJwt)).andExpect(status().isForbidden());
        mvc.perform(get("/api/loans").with(outsiderJwt)).andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(0));
        mvc.perform(get("/api/loans?status=ACTIVE&sort=lender.passwordHash").with(lenderJwt))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(1));
        mvc.perform(get("/api/loans?status=PAID").with(lenderJwt))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").value(0));
        String payment = "{\"amount\":250.00,\"reference\":\"transfer\"}";
        String pending = mvc.perform(post("/api/loans/{id}/repayments", id).with(borrowerJwt).contentType(MediaType.APPLICATION_JSON).content(payment))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.status").value("PENDING")).andReturn().getResponse().getContentAsString();
        long paymentId = new com.fasterxml.jackson.databind.ObjectMapper().readTree(pending).get("id").asLong();
        mvc.perform(post("/api/loans/{id}/repayments", id).with(borrowerJwt).contentType(MediaType.APPLICATION_JSON).content(payment)).andExpect(status().isConflict());
        mvc.perform(post("/api/loans/{id}/repayments/{paymentId}/confirm", id, paymentId).with(borrowerJwt)).andExpect(status().isForbidden());
        mvc.perform(get("/api/loans/{id}", id).with(borrowerJwt)).andExpect(jsonPath("$.remainingBalance").value(1000));
        mvc.perform(post("/api/loans/{id}/repayments/{paymentId}/reject", id, paymentId).with(lenderJwt)).andExpect(status().isOk()).andExpect(jsonPath("$.confirmedAt").isNotEmpty());
        String second = mvc.perform(post("/api/loans/{id}/repayments", id).with(borrowerJwt).contentType(MediaType.APPLICATION_JSON).content(payment)).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        long secondId = new com.fasterxml.jackson.databind.ObjectMapper().readTree(second).get("id").asLong();
        mvc.perform(post("/api/loans/{id}/repayments/{paymentId}/confirm", id, secondId).with(lenderJwt)).andExpect(status().isOk());
        mvc.perform(post("/api/loans/{id}/repayments/{paymentId}/confirm", id, secondId).with(lenderJwt)).andExpect(status().isConflict());
        mvc.perform(get("/api/loans/{id}", id).with(borrowerJwt)).andExpect(jsonPath("$.remainingBalance").value(750));
        for (String amount : new String[]{"0", "-1", "1.001", "750.01"}) {
            mvc.perform(post("/api/loans/{id}/repayments", id).with(borrowerJwt).contentType(MediaType.APPLICATION_JSON)
                    .content("{\"amount\":" + amount + "}")).andExpect(status().isBadRequest());
        }
        mvc.perform(post("/api/loans/{id}/repayments", id).with(outsiderJwt).contentType(MediaType.APPLICATION_JSON)
                .content("{\"amount\":750}")).andExpect(status().isForbidden());
        String finalPayment = mvc.perform(post("/api/loans/{id}/repayments", id).with(borrowerJwt)
                .contentType(MediaType.APPLICATION_JSON).content("{\"amount\":750}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        long finalId = new com.fasterxml.jackson.databind.ObjectMapper().readTree(finalPayment).get("id").asLong();
        var executor = java.util.concurrent.Executors.newFixedThreadPool(2);
        try {
            var start = new java.util.concurrent.CountDownLatch(1);
            java.util.concurrent.Callable<Integer> confirm = () -> {
                start.await();
                return mvc.perform(post("/api/loans/{id}/repayments/{paymentId}/confirm", id, finalId).with(lenderJwt))
                        .andReturn().getResponse().getStatus();
            };
            var first = executor.submit(confirm);
            var secondDecision = executor.submit(confirm);
            start.countDown();
            org.assertj.core.api.Assertions.assertThat(java.util.List.of(first.get(), secondDecision.get()))
                    .containsExactlyInAnyOrder(200, 409);
        } finally { executor.shutdownNow(); }
        mvc.perform(get("/api/loans/{id}", id).with(borrowerJwt)).andExpect(jsonPath("$.remainingBalance").value(0)).andExpect(jsonPath("$.status").value("PAID"));
        mvc.perform(get("/api/loans/{id}/repayments", id).with(lenderJwt)).andExpect(jsonPath("$.length()").value(3));
        mvc.perform(post("/api/loans/{id}/repayments", id).with(borrowerJwt).contentType(MediaType.APPLICATION_JSON)
                .content("{\"amount\":1}")).andExpect(status().isConflict());
    }
}
