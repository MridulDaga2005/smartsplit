package com.smartsplit.backend.controller;

import com.smartsplit.backend.service.ExpenseDraftService;
import com.smartsplit.backend.service.ExpenseDraftService.Draft;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/expenses/drafts")
public class ExpenseDraftController {

    private final ExpenseDraftService draftService;

    public ExpenseDraftController(ExpenseDraftService draftService) {
        this.draftService = draftService;
    }

    @PostMapping
    public List<Draft> extract(@Valid @RequestBody DraftRequest request) {
        return draftService.extract(request.note(), request.referenceDate());
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> handleDraftError(ResponseStatusException exception) {
        return ResponseEntity.status(exception.getStatusCode())
                .body(Map.of("error", exception.getReason()));
    }

    public record DraftRequest(
            @NotBlank @Size(max = 1500) String note,
            @NotNull LocalDate referenceDate
    ) {}
}
