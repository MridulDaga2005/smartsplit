package com.smartsplit.backend.service;

import com.smartsplit.backend.dto.CategoryExpenseSummary;
import com.smartsplit.backend.repository.BudgetRepository;
import com.smartsplit.backend.repository.ExpenseRepository;
import org.springframework.ai.tool.annotation.Tool;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

@Component
public class FinanceTools {
    // Same single-user demo as App.jsx. Never accept a user ID from the model.
    private static final long USER = 1L;
    private final ExpenseRepository expenses;
    private final BudgetRepository budgets;

    public FinanceTools(ExpenseRepository expenses, BudgetRepository budgets) {
        this.expenses = expenses;
        this.budgets = budgets;
    }

    public record Line(String label, String amount) {}
    public record Answer(String message, List<Line> lines) {}

    private List<CategoryExpenseSummary> rows(YearMonth month) {
        return expenses.getCategoryWiseExpenseSummary(USER, month.atDay(1), month.atEndOfMonth())
                .stream().sorted(Comparator.comparing(CategoryExpenseSummary::getTotalAmount).reversed()).toList();
    }

    private static String money(BigDecimal amount) {
        var format = NumberFormat.getNumberInstance(Locale.forLanguageTag("en-IN"));
        format.setMaximumFractionDigits(2);
        return "₹" + format.format(amount);
    }

    private static String label(YearMonth month) {
        return month.format(DateTimeFormatter.ofPattern("MMMM yyyy", Locale.ENGLISH));
    }

    private static BigDecimal total(List<CategoryExpenseSummary> rows, String category) {
        return rows.stream().filter(r -> category.isEmpty() || r.getCategoryName().equalsIgnoreCase(category))
                .map(CategoryExpenseSummary::getTotalAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    @Tool(description = "Monthly spending, category breakdown or top category. Empty category means all.")
    public Answer spending(String month, String category) {
        var date = YearMonth.parse(month);
        var rows = rows(date);
        var spent = total(rows, category);
        String scope = category.isEmpty() ? "" : " on " + category;
        if (spent.signum() == 0) {
            return new Answer("No expenses recorded" + scope + " in " + label(date) + ".", List.of());
        }
        String message = "You spent " + money(spent) + scope + " in " + label(date) + ".";
        if (!category.isEmpty()) return new Answer(message, List.of());
        return new Answer(message + " Your largest category was " + rows.getFirst().getCategoryName() + ".",
                rows.stream().map(r -> new Line(r.getCategoryName(), money(r.getTotalAmount()))).toList());
    }

    @Tool(description = "Overall monthly budget, spending and remaining amount. No category budgets exist.")
    public Answer budget(String month) {
        var date = YearMonth.parse(month);
        var spent = total(rows(date), "");
        var budget = budgets.findByUserIdAndYearAndMonth(USER, date.getYear(), date.getMonthValue());
        if (budget.isEmpty()) {
            return new Answer("No monthly budget set for " + label(date) + ". You spent " + money(spent) + ".", List.of());
        }
        var limit = budget.get().getAmount();
        var left = limit.subtract(spent);
        return new Answer("Overall budget for " + label(date) + " — " + money(left.abs())
                + (left.signum() < 0 ? " over budget." : " remaining."),
                List.of(new Line("Monthly budget", money(limit)), new Line("Spent", money(spent))));
    }

    @Tool(description = "Compare a month's spending with the preceding month. Empty category means all.")
    public Answer compare(String month, String category) {
        var date = YearMonth.parse(month);
        var before = date.minusMonths(1);
        var current = total(rows(date), category);
        var previous = total(rows(before), category);
        var change = current.subtract(previous);
        String trend = change.signum() == 0 ? "was unchanged" :
                (change.signum() > 0 ? "increased by " : "decreased by ") + money(change.abs());
        return new Answer((category.isEmpty() ? "Spending" : category + " spending") + " " + trend
                + " compared with " + label(before) + ".",
                List.of(new Line(label(date), money(current)), new Line(label(before), money(previous))));
    }
}
