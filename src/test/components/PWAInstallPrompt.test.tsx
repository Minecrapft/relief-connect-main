import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { PWAInstallPrompt } from "@/components/PWAInstallPrompt";

// Mock the usePWA hook
vi.mock("@/hooks/usePWA", () => ({
  usePWA: vi.fn(),
}));

import { usePWA } from "@/hooks/usePWA";

const mockedUsePWA = vi.mocked(usePWA);

describe("PWAInstallPrompt", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Clear localStorage
    localStorage.clear();
  });

  it("should not render when not installable and online", () => {
    mockedUsePWA.mockReturnValue({
      canInstall: false,
      isInstalled: false,
      isOffline: false,
      install: vi.fn(),
    });

    const { container } = render(<PWAInstallPrompt />);
    expect(container.firstChild).toBeNull();
  });

  it("should show install prompt when canInstall is true", () => {
    mockedUsePWA.mockReturnValue({
      canInstall: true,
      isInstalled: false,
      isOffline: false,
      install: vi.fn(),
    });

    render(<PWAInstallPrompt />);
    expect(screen.getByText("Install QRelief")).toBeInTheDocument();
    expect(screen.getByText("Add to your home screen for offline access")).toBeInTheDocument();
  });

  it("should call install function when Install button clicked", () => {
    const mockInstall = vi.fn();
    mockedUsePWA.mockReturnValue({
      canInstall: true,
      isInstalled: false,
      isOffline: false,
      install: mockInstall,
    });

    render(<PWAInstallPrompt />);
    const installButton = screen.getByText("Install");
    fireEvent.click(installButton);
    expect(mockInstall).toHaveBeenCalled();
  });

  it("should hide prompt when dismissed", () => {
    mockedUsePWA.mockReturnValue({
      canInstall: true,
      isInstalled: false,
      isOffline: false,
      install: vi.fn(),
    });

    const { container } = render(<PWAInstallPrompt />);
    const dismissButton = screen.getByText("Not now");
    fireEvent.click(dismissButton);

    // After dismissal, prompt should not be visible
    expect(container.firstChild).toBeNull();
  });

  it("should show offline indicator when offline", () => {
    mockedUsePWA.mockReturnValue({
      canInstall: false,
      isInstalled: false,
      isOffline: true,
      install: vi.fn(),
    });

    render(<PWAInstallPrompt />);
    expect(screen.getByText("You're offline")).toBeInTheDocument();
  });

  it("should show back online indicator when coming back online", () => {
    const { rerender } = render(
      <PWAInstallPrompt />
    );

    mockedUsePWA.mockReturnValue({
      canInstall: false,
      isInstalled: false,
      isOffline: true,
      install: vi.fn(),
    });

    rerender(<PWAInstallPrompt />);
    expect(screen.getByText("You're offline")).toBeInTheDocument();

    // Come back online
    mockedUsePWA.mockReturnValue({
      canInstall: false,
      isInstalled: false,
      isOffline: false,
      install: vi.fn(),
    });

    rerender(<PWAInstallPrompt />);
    expect(screen.getByText("Back online")).toBeInTheDocument();
  });

  it("should not show install prompt if recently dismissed", () => {
    // Set dismissal timestamp to now
    localStorage.setItem("pwaPromptDismissed", Date.now().toString());

    mockedUsePWA.mockReturnValue({
      canInstall: true,
      isInstalled: false,
      isOffline: false,
      install: vi.fn(),
    });

    const { container } = render(<PWAInstallPrompt />);
    expect(container.firstChild).toBeNull();
  });

  it("should show install prompt if dismissed more than 7 days ago", () => {
    // Set dismissal timestamp to 8 days ago
    const eightDaysAgo = Date.now() - 8 * 24 * 60 * 60 * 1000;
    localStorage.setItem("pwaPromptDismissed", eightDaysAgo.toString());

    mockedUsePWA.mockReturnValue({
      canInstall: true,
      isInstalled: false,
      isOffline: false,
      install: vi.fn(),
    });

    render(<PWAInstallPrompt />);
    expect(screen.getByText("Install QRelief")).toBeInTheDocument();
  });
});
