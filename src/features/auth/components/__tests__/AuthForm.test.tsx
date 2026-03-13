import React from "react";
import { render, screen, fireEvent } from "@testing-library/react-native";

/**
 * Tests for the AuthForm component.
 *
 * Why: AuthForm is reused for both login and register screens.
 * We test it validates inputs and calls the submit handler correctly.
 */

// Import after mocks are set up
import { AuthForm } from "../AuthForm";

describe("AuthForm", () => {
  const mockOnSubmit = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should disable submit button when email is empty", () => {
    render(<AuthForm mode="login" onSubmit={mockOnSubmit} />);
    const submitButton = screen.getByRole("button", { name: /sign in/i });
    expect(submitButton).toBeDisabled();
  });

  it("should disable submit button when password is less than 6 chars", () => {
    render(<AuthForm mode="login" onSubmit={mockOnSubmit} />);

    fireEvent.changeText(screen.getByPlaceholderText(/email/i), "test@example.com");
    fireEvent.changeText(screen.getByPlaceholderText(/password/i), "12345");

    const submitButton = screen.getByRole("button", { name: /sign in/i });
    expect(submitButton).toBeDisabled();
  });

  it("should call onSubmit with email and password when form is valid", () => {
    render(<AuthForm mode="login" onSubmit={mockOnSubmit} />);

    fireEvent.changeText(screen.getByPlaceholderText(/email/i), "test@example.com");
    fireEvent.changeText(screen.getByPlaceholderText(/password/i), "password123");

    const submitButton = screen.getByRole("button", { name: /sign in/i });
    fireEvent.press(submitButton);

    expect(mockOnSubmit).toHaveBeenCalledWith({
      email: "test@example.com",
      password: "password123",
    });
  });

  it("should show display name field when mode is 'register'", () => {
    render(<AuthForm mode="register" onSubmit={mockOnSubmit} />);
    expect(screen.getByPlaceholderText(/display name/i)).toBeTruthy();
  });

  it("should include displayName in onSubmit when mode is 'register'", () => {
    render(<AuthForm mode="register" onSubmit={mockOnSubmit} />);

    fireEvent.changeText(screen.getByPlaceholderText(/display name/i), "Test User");
    fireEvent.changeText(screen.getByPlaceholderText(/email/i), "test@example.com");
    fireEvent.changeText(screen.getByPlaceholderText(/password/i), "password123");

    const submitButton = screen.getByRole("button", { name: /create account/i });
    fireEvent.press(submitButton);

    expect(mockOnSubmit).toHaveBeenCalledWith({
      email: "test@example.com",
      password: "password123",
      displayName: "Test User",
    });
  });

  it("should display error message when error prop is set", () => {
    render(
      <AuthForm
        mode="login"
        onSubmit={mockOnSubmit}
        error="Invalid login credentials"
      />
    );
    expect(screen.getByText("Invalid login credentials")).toBeTruthy();
  });
});
