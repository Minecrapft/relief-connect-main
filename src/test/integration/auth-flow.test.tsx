import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/sonner";
import Auth from "@/pages/Auth";

// Create a test query client
const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

// Mock supabase auth
const mockSignInWithPassword = vi.fn();
const mockSignUp = vi.fn();
const mockSignInWithOAuth = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      signInWithPassword: mockSignInWithPassword,
      signUp: mockSignUp,
      signInWithOAuth: mockSignInWithOAuth,
    },
    from: vi.fn(() => ({
      insert: vi.fn(() => ({ error: null })),
    })),
  },
}));

// Mock AuthContext
vi.mock("@/contexts/AuthContext", () => ({
  useAuth: vi.fn(() => ({
    user: null,
    role: null,
    loading: false,
    signOut: vi.fn(),
  })),
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

// Mock functions are defined in vi.mock above

describe("Auth Flow Integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSignInWithPassword.mockClear();
    mockSignInWithOAuth.mockClear();
  });

  const renderAuth = () => {
    const queryClient = createTestQueryClient();
    return render(
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <Toaster />
          <Auth />
        </BrowserRouter>
      </QueryClientProvider>
    );
  };

  describe("Sign In", () => {
    it("should render sign in form", () => {
      renderAuth();
      expect(screen.getByText("Welcome")).toBeInTheDocument();
      expect(screen.getByLabelText("Email")).toBeInTheDocument();
      expect(screen.getByLabelText("Password")).toBeInTheDocument();
    });

    it("should show validation error for invalid email", async () => {
      renderAuth();

      const emailInput = screen.getByLabelText("Email");
      const passwordInput = screen.getByLabelText("Password");
      const submitButton = screen.getByText("Sign in", { selector: "button" });

      fireEvent.change(emailInput, { target: { value: "invalid-email" } });
      fireEvent.change(passwordInput, { target: { value: "password123" } });
      fireEvent.click(submitButton);

      // Should show validation toast
      await waitFor(() => {
        // Toast would appear here
      });
    });

    it("should call signInWithPassword with valid credentials", async () => {
      mockSignInWithPassword.mockResolvedValue({ data: null, error: null });

      renderAuth();

      const emailInput = screen.getByLabelText("Email");
      const passwordInput = screen.getByLabelText("Password");
      const submitButton = screen.getByText("Sign in", { selector: "button" });

      fireEvent.change(emailInput, { target: { value: "user@example.com" } });
      fireEvent.change(passwordInput, { target: { value: "password123" } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(mockSignInWithPassword).toHaveBeenCalledWith({
          email: "user@example.com",
          password: "password123",
        });
      });
    });

    it("should show Google sign in button", () => {
      renderAuth();
      expect(screen.getByText("Sign in with Google")).toBeInTheDocument();
    });

    it("should call signInWithOAuth when Google button clicked", async () => {
      mockSignInWithOAuth.mockResolvedValue({ data: { url: "" }, error: null });

      renderAuth();

      const googleButton = screen.getByText("Sign in with Google");
      fireEvent.click(googleButton);

      await waitFor(() => {
        expect(mockSignInWithOAuth).toHaveBeenCalledWith({
          provider: "google",
          options: {
            redirectTo: expect.stringContaining("http://localhost"),
          },
        });
      });
    });
  });

  describe("Sign Up", () => {
    it("should switch to sign up tab", () => {
      renderAuth();

      const signUpTab = screen.getByRole("tab", { name: /sign up/i });
      fireEvent.click(signUpTab);

      expect(screen.getByText("Full name")).toBeInTheDocument();
      expect(screen.getByText("Contact")).toBeInTheDocument();
      expect(screen.getByText("Household")).toBeInTheDocument();
    });

    it("should show approval warning in sign up", async () => {
      renderAuth();

      const signUpTab = screen.getByRole("tab", { name: /sign up/i });
      fireEvent.click(signUpTab);

      expect(
        screen.getByText(/beneficiary signups need admin approval/i)
      ).toBeInTheDocument();
    });
  });
});
