package com.eventtracker.dto;

import com.eventtracker.entity.AppUser;
import com.eventtracker.entity.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class AuthDto {
    private AuthDto() {
    }

    public record SignUp(
            @NotBlank(message = "Введите имя и фамилию")
            @Size(max = 120, message = "Имя должно содержать не более 120 символов")
            String fullName,
            @NotBlank(message = "Введите электронную почту")
            @Email(message = "Проверьте адрес электронной почты")
            @Size(max = 254, message = "Адрес слишком длинный")
            String email,
            @NotBlank(message = "Введите пароль")
            @Size(min = 8, max = 72, message = "Пароль должен содержать от 8 до 72 символов")
            String password,
            @NotNull(message = "Выберите роль") Role role
    ) {
    }

    public record UserView(Long id, String fullName, String email, Role role) {
        public static UserView from(AppUser user) {
            return new UserView(user.getId(), user.getFullName(), user.getEmail(), user.getRole());
        }
    }

    public record CsrfView(String headerName, String token) {
    }
}
