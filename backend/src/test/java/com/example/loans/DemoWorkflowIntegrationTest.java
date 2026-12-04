package com.example.loans;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {"APP_JWT_SECRET=01234567890123456789012345678901", "spring.datasource.url=jdbc:h2:mem:demo-test;DB_CLOSE_DELAY=-1", "spring.jpa.hibernate.ddl-auto=create-drop"})
@AutoConfigureMockMvc
class DemoWorkflowIntegrationTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;

    @Test void twoIndependentPairsCompletePayoff() throws Exception {
        for (int pair = 1; pair <= 2; pair++) {
            String lenderEmail = "demo-lender" + pair + "@example.test";
            String borrowerEmail = "demo-borrower" + pair + "@example.test";
            String lender = registerAndLogin(lenderEmail, "LENDER");
            String borrower = registerAndLogin(borrowerEmail, "BORROWER");
            JsonNode loan = postJson("/api/loans", lender,
                    "{\"borrowerEmail\":\"" + borrowerEmail + "\",\"principal\":1000,\"purpose\":\"Demo\"}", 201);
            String path = "/api/loans/" + loan.get("id").asLong();
            mvc.perform(get(path).header("Authorization", "Bearer " + borrower)).andExpect(status().isOk()).andExpect(jsonPath("$.remainingBalance").value(1000));
            JsonNode payment = postJson(path + "/repayments", borrower, "{\"amount\":250,\"reference\":\"demo transfer\"}", 201);
            mvc.perform(get(path).header("Authorization", "Bearer " + lender)).andExpect(jsonPath("$.remainingBalance").value(1000));
            postJson(path + "/repayments/" + payment.get("id").asLong() + "/confirm", lender, "{}", 200);
            mvc.perform(get(path).header("Authorization", "Bearer " + borrower)).andExpect(jsonPath("$.remainingBalance").value(750));
            JsonNode last = postJson(path + "/repayments", borrower, "{\"amount\":750}", 201);
            postJson(path + "/repayments/" + last.get("id").asLong() + "/confirm", lender, "{}", 200);
            for (String token : new String[]{lender, borrower}) {
                mvc.perform(get(path).header("Authorization", "Bearer " + token)).andExpect(status().isOk()).andExpect(jsonPath("$.remainingBalance").value(0)).andExpect(jsonPath("$.status").value("PAID"));
                mvc.perform(get(path + "/repayments").header("Authorization", "Bearer " + token)).andExpect(jsonPath("$.length()").value(2));
            }
        }
    }

    private String registerAndLogin(String email, String role) throws Exception {
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Demo\",\"email\":\"" + email + "\",\"password\":\"password123\",\"role\":\"" + role + "\"}"))
                .andExpect(status().isCreated());
        String response = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"password123\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return json.readTree(response).get("token").asText();
    }

    private JsonNode postJson(String path, String token, String body, int expected) throws Exception {
        String response = mvc.perform(post(path).header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().is(expected)).andReturn().getResponse().getContentAsString();
        return json.readTree(response);
    }
}
