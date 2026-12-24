package com.smartsplit.backend.controller;

import com.smartsplit.backend.service.FinanceChat;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestController
@RequestMapping("/api/chat")
public class FinanceChatController {
    private final FinanceChat chat;

    public FinanceChatController(FinanceChat chat) {
        this.chat = chat;
    }

    public record Question(@NotBlank @Size(max = 500) String message, @Valid FinanceChat.Topic previous) {}

    @PostMapping
    public FinanceChat.Reply ask(@Valid @RequestBody Question request) {
        return chat.ask(request.message(), request.previous());
    }

    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<Map<String, String>> error(ResponseStatusException e) {
        return ResponseEntity.status(e.getStatusCode()).body(Map.of("error", e.getReason()));
    }
}
