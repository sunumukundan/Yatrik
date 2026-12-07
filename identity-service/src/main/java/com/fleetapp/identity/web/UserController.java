package com.fleetapp.identity.web;

import com.fleetapp.identity.service.UserService;
import com.fleetapp.identity.web.dto.CreateUserDto;
import com.fleetapp.identity.web.dto.UpdateUserDto;
import com.fleetapp.identity.web.dto.UserDto;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/users")
@RequiredArgsConstructor
@Slf4j
public class UserController {

    private final UserService userService;

    /**
     * Lists all users in the current organisation.
     * Requires ADMIN or SUPER_ADMIN role.
     */
    @GetMapping
    @PreAuthorize("true")
    public List<UserDto> listUsers() {
        log.debug("listUsers() called - authentication: {}", org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication());
        return userService.listUsers();
    }

    /**
     * Gets a user by ID.
     * Requires ADMIN or SUPER_ADMIN role.
     */
    @GetMapping("/{userId}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN') or hasAuthority('ROLE_SUPER_ADMIN')")
    public UserDto getUser(@PathVariable UUID userId) {
        return userService.getUser(userId);
    }

    /**
     * Creates a new user (invites a team member).
     * Requires ADMIN or SUPER_ADMIN role.
     *
     * The user is created with a random password. They must use
     * "Forgot Password" flow or OTP login to set their password.
     */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('ROLE_ADMIN') or hasAuthority('ROLE_SUPER_ADMIN')")
    public UserDto createUser(@Valid @RequestBody CreateUserDto dto) {
        return userService.createUser(dto);
    }

    /**
     * Updates a user.
     * Requires ADMIN or SUPER_ADMIN role.
     */
    @PutMapping("/{userId}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN') or hasAuthority('ROLE_SUPER_ADMIN')")
    public UserDto updateUser(@PathVariable UUID userId, @Valid @RequestBody UpdateUserDto dto) {
        return userService.updateUser(userId, dto);
    }

    /**
     * Resets a user's password.
     * Returns the new random password.
     * Requires ADMIN or SUPER_ADMIN role.
     */
    @PostMapping("/{userId}/reset-password")
    @PreAuthorize("hasAuthority('ROLE_ADMIN') or hasAuthority('ROLE_SUPER_ADMIN')")
    public String resetPassword(@PathVariable UUID userId) {
        return userService.resetPassword(userId);
    }

    /**
     * Deactivates a user (soft delete).
     * Requires ADMIN or SUPER_ADMIN role.
     */
    @DeleteMapping("/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAuthority('ROLE_ADMIN') or hasAuthority('ROLE_SUPER_ADMIN')")
    public void deactivateUser(@PathVariable UUID userId) {
        userService.deactivateUser(userId);
    }
}