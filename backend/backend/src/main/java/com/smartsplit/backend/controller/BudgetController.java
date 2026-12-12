
package com.smartsplit.backend.controller;

import com.smartsplit.backend.dto.BudgetRequest;
import com.smartsplit.backend.dto.BudgetResponse;
import com.smartsplit.backend.dto.BudgetSummaryResponse;
import com.smartsplit.backend.entity.Budget;
import com.smartsplit.backend.service.BudgetService;

import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/budgets")
public class BudgetController {

    private final BudgetService budgetService;

    public BudgetController(BudgetService budgetService) {
        this.budgetService = budgetService;
    }

    // API to create or update a monthly budget
    @PostMapping
    public ResponseEntity<BudgetResponse> setBudget(
            @Valid @RequestBody BudgetRequest request) {

        Budget budget = budgetService.setBudget(
                request.getUserId(),
                request.getAmount(),
                request.getYear(),
                request.getMonth()
        );

        BudgetResponse response = toResponse(budget);

        return ResponseEntity.ok(response);
    }

    // API to retrieve a user's budget for a particular month
    @GetMapping("/user/{userId}")
    public ResponseEntity<BudgetResponse> getBudget(
            @PathVariable Long userId,
            @RequestParam int year,
            @RequestParam int month) {

        Budget budget = budgetService.getBudget(userId, year, month);

        return ResponseEntity.ok(toResponse(budget));
    }

    // API to retrieve budget usage and remaining amount
    @GetMapping("/user/{userId}/summary")
    public ResponseEntity<BudgetSummaryResponse> getBudgetSummary(
            @PathVariable Long userId,
            @RequestParam int year,
            @RequestParam int month) {

        BudgetSummaryResponse summary =
                budgetService.getBudgetSummary(userId, year, month);

        return ResponseEntity.ok(summary);
    }

    // Convert Budget entity to BudgetResponse
    private BudgetResponse toResponse(Budget budget) {
        return new BudgetResponse(
                budget.getId(),
                budget.getUser().getId(),
                budget.getAmount(),
                budget.getYear(),
                budget.getMonth()
        );
    }
}