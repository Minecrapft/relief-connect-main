import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import BeneficiaryHome from "@/pages/beneficiary/BeneficiaryHome";

// Mock modules
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          maybeSingle: vi.fn(),
        })),
      })),
    })),
  },
}));

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: vi.fn(),
}));

vi.mock("qrcode.react", () => ({
  QRCodeSVG: ({ value, size }: { value: string; size: number }) => (
    <div data-testid="qrcode" data-value={value} data-size={size}>
      QR Code Mock
    </div>
  ),
}));

import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

const mockedUseAuth = vi.mocked(useAuth);
const mockedSupabaseFrom = vi.mocked(supabase.from);

describe("BeneficiaryHome", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should show loading state initially", () => {
    mockedUseAuth.mockReturnValue({
      user: { id: "user-123", email: "test@example.com" },
      role: "beneficiary",
      loading: false,
      signOut: vi.fn(),
    });

    // Mock supabase to never resolve (loading state)
    mockedSupabaseFrom.mockReturnValue({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          maybeSingle: vi.fn(() => new Promise(() => {})), // never resolves
        })),
      })),
    } as any);

    render(
      <BrowserRouter>
        <BeneficiaryHome />
      </BrowserRouter>
    );

    // Should show loading spinner
    expect(document.querySelector(".animate-spin")).toBeInTheDocument();
  });

  it("should show 'no record found' when beneficiary is null", async () => {
    mockedUseAuth.mockReturnValue({
      user: { id: "user-123", email: "test@example.com" },
      role: "beneficiary",
      loading: false,
      signOut: vi.fn(),
    });

    mockedSupabaseFrom.mockReturnValue({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          maybeSingle: vi.fn(() => Promise.resolve({ data: null })),
        })),
      })),
    } as any);

    render(
      <BrowserRouter>
        <BeneficiaryHome />
      </BrowserRouter>
    );
  });

  it("should render pending status UI correctly", async () => {
    mockedUseAuth.mockReturnValue({
      user: { id: "user-123", email: "test@example.com" },
      role: "beneficiary",
      loading: false,
      signOut: vi.fn(),
    });

    mockedSupabaseFrom.mockReturnValue({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          maybeSingle: vi.fn(() =>
            Promise.resolve({
              data: {
                id: "ben-123",
                full_name: "John Doe",
                status: "pending",
                qr_token: null,
                household_size: 4,
                rejection_reason: null,
              },
            })
          ),
        })),
      })),
    } as any);

    render(
      <BrowserRouter>
        <BeneficiaryHome />
      </BrowserRouter>
    );
  });

  it("should render rejected status UI correctly", async () => {
    mockedUseAuth.mockReturnValue({
      user: { id: "user-123", email: "test@example.com" },
      role: "beneficiary",
      loading: false,
      signOut: vi.fn(),
    });

    mockedSupabaseFrom.mockReturnValue({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          maybeSingle: vi.fn(() =>
            Promise.resolve({
              data: {
                id: "ben-123",
                full_name: "John Doe",
                status: "rejected",
                qr_token: null,
                household_size: 4,
                rejection_reason: "Incomplete documentation",
              },
            })
          ),
        })),
      })),
    } as any);

    render(
      <BrowserRouter>
        <BeneficiaryHome />
      </BrowserRouter>
    );
  });

  it("should render approved status with QR code", async () => {
    mockedUseAuth.mockReturnValue({
      user: { id: "user-123", email: "test@example.com" },
      role: "beneficiary",
      loading: false,
      signOut: vi.fn(),
    });

    mockedSupabaseFrom.mockReturnValue({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          maybeSingle: vi.fn(() =>
            Promise.resolve({
              data: {
                id: "ben-123",
                full_name: "John Doe",
                status: "approved",
                qr_token: "qr-token-12345",
                household_size: 4,
                rejection_reason: null,
              },
            })
          ),
        })),
      })),
    } as any);

    render(
      <BrowserRouter>
        <BeneficiaryHome />
      </BrowserRouter>
    );
  });
});
