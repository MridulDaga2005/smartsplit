package com.smartsplit.backend.service;

import com.smartsplit.backend.repository.CategoryRepository;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.json.JsonMapper;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ExpenseDraftServiceTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 23);
    private final JsonMapper json = new JsonMapper();
    private final CategoryRepository categories = mock(CategoryRepository.class);
    private final ExpenseDraftService service = new ExpenseDraftService(categories, json, "", "test-model");

    @Test
    void handlesDateBetweenBreakfastAndPriceWithoutCallingGemini() {
        var configured = new ExpenseDraftService(categories, json, "unused", "test-model");
        assertEquals(List.of(new ExpenseDraftService.Draft("Breakfast", "150", null, TODAY,
                "nashta aaj 150")), configured.extract("nashta aaj 150", TODAY));
    }

    @Test
    void preservesOriginalQuotesForUncategorizedPurchases() {
        String response = completed("""
                {"expenses":[
                  {"description":"Binding","amount":"90","source":"binding 90"},
                  {"description":"Tailoring","amount":"1250","source":"सिलाई 1250"},
                  {"description":"Tailoring","amount":"125","source":"सिलाई 125"}
                ]}
                """);
        var drafts = service.parseResponse(response, "Binding:  90 aur सिलाई ₹1,250", TODAY, Map.of());
        assertEquals(List.of("Binding:  90", "सिलाई ₹1,250"),
                drafts.stream().map(ExpenseDraftService.Draft::source).toList());
    }

    @Test
    void parsesGroundedExpensesAndLeavesUnclearFieldsBlank() {
        String response = completed("""
                {"expenses":[
                  {"description":"Auto","amount":"180","category":"Transport","date":"2026-12-22","source":"auto 180"},
                  {"description":"Chai","amount":null,"category":"Unknown","date":"2026-02-30","source":"chai"},
                  {"description":"Shoes","amount":"400","category":"Shopping","date":"2026-12-23","source":"shoes 400"}
                ]}
                """);

        var drafts = service.parseResponse(response, "kal auto 180 aur chai", TODAY, Map.of("Transport", 2L));

        assertEquals(List.of(
                new ExpenseDraftService.Draft("Auto", "180", 2L, TODAY.minusDays(1), "auto 180"),
                new ExpenseDraftService.Draft("Chai", null, null, null, "chai")
        ), drafts);
    }

    @Test
    void rejectsUnsupportedAmountAndFutureDate() {
        String response = completed("""
                {"expenses":[
                  {"description":"Lunch","amount":"3.141","category":"Food","date":"2026-12-24","source":"lunch"}
                ]}
                """);

        var draft = service.parseResponse(response, "lunch", TODAY, Map.of("Food", 1L)).getFirst();

        assertNull(draft.amount());
        assertNull(draft.expenseDate());
    }

    @Test
    void returnsNoDraftsForNotesWithoutExpenses() {
        assertTrue(service.parseResponse(completed("{\"expenses\":[]}"), "hello", TODAY, Map.of()).isEmpty());
    }

    @Test
    void reportsIncompleteResponsesAndRefusals() {
        for (String response : List.of(
                "{\"candidates\":[{\"finishReason\":\"MAX_TOKENS\"}]}",
                "{\"promptFeedback\":{\"blockReason\":\"SAFETY\"}}"
        )) {
            var error = assertThrows(ResponseStatusException.class,
                    () -> service.parseResponse(response, "lunch", TODAY, Map.of()));
            assertEquals(HttpStatus.BAD_GATEWAY, error.getStatusCode());
        }
    }

    @Test
    void reportsMissingCredentialsBeforeReadingCategories() {
        var error = assertThrows(ResponseStatusException.class, () -> service.extract("lunch 120", TODAY));

        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, error.getStatusCode());
        verifyNoInteractions(categories);
    }

    private String completed(String outputText) {
        return json.writeValueAsString(Map.of(
                "candidates", List.of(Map.of(
                        "finishReason", "STOP",
                        "content", Map.of("parts", List.of(
                                Map.of("thought", true, "text", "ignored"),
                                Map.of("text", outputText)
                        ))
                ))
        ));
    }
}
