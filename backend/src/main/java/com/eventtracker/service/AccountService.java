package com.eventtracker.service;

import com.eventtracker.dto.AuthDto.SignUp;
import com.eventtracker.dto.AuthDto.UserView;
import com.eventtracker.entity.AppUser;
import com.eventtracker.repository.AppUserRepository;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AccountService implements UserDetailsService {
    private final AppUserRepository users;
    private final PasswordEncoder passwords;

    public AccountService(AppUserRepository users, PasswordEncoder passwords) {
        this.users = users;
        this.passwords = passwords;
    }

    public UserView register(SignUp input) {
        if (input.password().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Пароль не должен превышать 72 байта");
        }
        String email = normalizeEmail(input.email());
        AppUser account = new AppUser(input.fullName().strip(), email, passwords.encode(input.password()), input.role());
        try {
            return UserView.from(users.saveAndFlush(account));
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Аккаунт с таким адресом уже существует", exception);
        }
    }

    public AppUser account(String email) {
        return users.findByEmail(normalizeEmail(email))
                .orElseThrow(() -> new UsernameNotFoundException("Аккаунт не найден"));
    }

    @Override
    public UserDetails loadUserByUsername(String username) {
        AppUser user = account(username);
        return User.withUsername(user.getEmail())
                .password(user.getPasswordHash())
                .roles(user.getRole().name())
                .build();
    }

    private String normalizeEmail(String email) {
        return email.strip().toLowerCase(Locale.ROOT);
    }
}
