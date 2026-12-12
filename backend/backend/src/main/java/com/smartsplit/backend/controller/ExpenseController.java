
package com.smartsplit.backend.controller;

import com.smartsplit.backend.dto.CategoryExpenseSummary;
import com.smartsplit.backend.dto.ExpenseRequest;
import com.smartsplit.backend.dto.ExpenseResponse;
import com.smartsplit.backend.entity.Expense;
import com.smartsplit.backend.service.ExpenseService;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/expenses")
public class ExpenseController {

    private final ExpenseService expenseService;

    public ExpenseController(ExpenseService expenseService) {
        this.expenseService = expenseService;
    }

    // API to add a new expense
    @PostMapping
    public ResponseEntity<ExpenseResponse> addExpense(
            @Valid @RequestBody ExpenseRequest request) {

        Expense expense = expenseService.addExpense(
                request.getAmount(),
                request.getDescription(),
                request.getExpenseDate(),
                request.getUserId(),
                request.getCategoryId()
        );

        ExpenseResponse response = toResponse(expense);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // API to retrieve all expenses for a user
    @GetMapping("/user/{userId}")
    public ResponseEntity<List<ExpenseResponse>> getUserExpenses(
            @PathVariable Long userId) {

        List<ExpenseResponse> expenses =
                expenseService.getUserExpenses(userId)
                        .stream()
                        .map(this::toResponse)
                        .toList();

        return ResponseEntity.ok(expenses);
    }

    // API to retrieve the monthly expense total for a user
    @GetMapping("/user/{userId}/monthly-total")
    public ResponseEntity<BigDecimal> getMonthlyExpenseTotal(
            @PathVariable Long userId,
            @RequestParam int year,
            @RequestParam int month) {

        BigDecimal total = expenseService.getMonthlyExpenseTotal(
                userId, year, month
        );

        return ResponseEntity.ok(total);
    }

    // API to retrieve category-wise expense totals for a month
    @GetMapping("/user/{userId}/category-summary")
    public ResponseEntity<List<CategoryExpenseSummary>> getCategoryWiseExpenseSummary(
            @PathVariable Long userId,
            @RequestParam int year,
            @RequestParam int month) {

        List<CategoryExpenseSummary> summary =
                expenseService.getCategoryWiseExpenseSummary(
                        userId, year, month
                );

        return ResponseEntity.ok(summary);
    }

    // Convert Expense entity to ExpenseResponse
    private ExpenseResponse toResponse(Expense expense) {
        return new ExpenseResponse(
                expense.getId(),
                expense.getAmount(),
                expense.getDescription(),
                expense.getExpenseDate(),
                expense.getUser().getId(),
                expense.getCategory().getId(),
                expense.getCategory().getName()
        );
    }
}