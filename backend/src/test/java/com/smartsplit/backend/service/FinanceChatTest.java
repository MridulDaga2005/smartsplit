package com.smartsplit.backend.service;

import com.smartsplit.backend.dto.CategoryExpenseSummary;
import com.smartsplit.backend.entity.Budget;
import com.smartsplit.backend.repository.*;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.json.JsonMapper;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class FinanceChatTest {
    @Test void handlesSpokenEnglishAndHindiTotals() {
        var now = YearMonth.of(2026, 1);
        assertEquals(now, FinanceChat.spendingMonth("How much have I spent this month?", now));
        assertEquals(now, FinanceChat.spendingMonth("मैंने इस महीने कितना पैसा खर्च किया है।", now));
        assertEquals(now.minusMonths(1), FinanceChat.spendingMonth("पिछले महीने मैंने कितना खर्च किया", now));
        assertEquals(YearMonth.of(2025, 9), FinanceChat.spendingMonth("मैंने सितंबर में कितना खर्च किया?", now));
        assertNull(FinanceChat.spendingMonth("मैंने इस महीने खाने पर कितना खर्च किया", now));
    }
    @Test void answersHinglishMonthlyTotalWithNoGeminiKey() {
        var reply = chat.ask("maine september mai kitna paisa kharch kiya?", null);
        var month = YearMonth.parse(reply.topic().month());
        assertEquals(9, month.getMonthValue());
        verify(expenses).getCategoryWiseExpenseSummary(1L, month.atDay(1), month.atEndOfMonth());
    }

    @Test void resolvesNamedMonthsWithoutDroppingFilters() {
        var now = YearMonth.of(2026, 2);
        assertEquals(YearMonth.of(2025, 9), FinanceChat.spendingMonth("Sept mein kitna kharcha hua?", now));
        assertEquals(YearMonth.of(2024, 9), FinanceChat.spendingMonth("How much did I spend in September 2024?", now));
        assertNull(FinanceChat.spendingMonth("September mein food pe kitna kharch kiya?", now));
        assertNull(FinanceChat.spendingMonth("spending in September and October", now));
    }
    private final ExpenseRepository expenses = mock(ExpenseRepository.class);
    private final BudgetRepository budgets = mock(BudgetRepository.class);
    private final FinanceChat chat = new FinanceChat(new FinanceTools(expenses, budgets),
            mock(CategoryRepository.class), new JsonMapper(), "", "test");

    private CategoryExpenseSummary row(String name, String amount) {
        return new CategoryExpenseSummary() {
            public Long getCategoryId() { return 1L; }
            public String getCategoryName() { return name; }
            public BigDecimal getTotalAmount() { return new BigDecimal(amount); }
        };
    }

    @Test void handlesShortcutsWithoutGemini() {
        assertTrue(chat.ask("Show this month's spending", null).answer().message().contains("No expenses"));
        assertTrue(chat.ask("How much budget is left?", null).answer().message().contains("No monthly budget"));
        assertThrows(ResponseStatusException.class, () -> chat.ask("Food?", null));
    }

    @Test void comparesOnlySelectedCategoryAcrossNewYear() {
        when(expenses.getCategoryWiseExpenseSummary(1L, LocalDate.of(2026,1,1), LocalDate.of(2026,1,31)))
                .thenReturn(List.of(row("Food","125.50"),row("Rent","3000")));
        when(expenses.getCategoryWiseExpenseSummary(1L, LocalDate.of(2025,12,1), LocalDate.of(2025,12,31)))
                .thenReturn(List.of(row("Food","100.25")));
        var reply = chat.run(new FinanceChat.Topic("compare","2026-01","Food"), List.of("Food"));
        assertTrue(reply.answer().message().contains("₹25.25"));
    }

    @Test void showsOverBudget() {
        var budget = new Budget();
        budget.setAmount(new BigDecimal("100"));
        when(budgets.findByUserIdAndYearAndMonth(1L,2026,2)).thenReturn(Optional.of(budget));
        when(expenses.getCategoryWiseExpenseSummary(eq(1L),any(),any())).thenReturn(List.of(row("Food","150")));
        assertTrue(chat.run(new FinanceChat.Topic("budget","2026-02",""), List.of())
                .answer().message().contains("₹50 over budget"));
    }

    @Test void rejectsUnknownToolsMonthsAndCategoriesBeforeDatabaseAccess() {
        for (var topic : List.of(new FinanceChat.Topic("delete","2026-02",""),
                new FinanceChat.Topic("spending","2026-13",""),new FinanceChat.Topic("compare","2026-02","Unknown"))) {
            assertNull(chat.run(topic,List.of()).topic());
        }
        verifyNoInteractions(expenses,budgets);
    }
}
