package com.eventtracker.controller;

import com.eventtracker.dto.AuthDto.CsrfView;
import com.eventtracker.dto.AuthDto.SignUp;
import com.eventtracker.dto.AuthDto.UserView;
import com.eventtracker.service.AccountService;
import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.http.HttpStatus;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AccountService accounts;

    public AuthController(AccountService accounts) {
        this.accounts = accounts;
    }

    @GetMapping("/csrf")
    public CsrfView csrf(CsrfToken token) {
        return new CsrfView(token.getHeaderName(), token.getToken());
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public UserView register(@Valid @RequestBody SignUp input) {
        return accounts.register(input);
    }

    @GetMapping("/me")
    public UserView me(Principal principal) {
        return UserView.from(accounts.account(principal.getName()));
    }
}
