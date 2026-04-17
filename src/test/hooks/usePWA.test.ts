import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { usePWA } from "@/hooks/usePWA";

describe("usePWA hook", () => {
  let addEventListenerMock: ReturnType<typeof vi.fn>;
  let removeEventListenerMock: ReturnType<typeof vi.fn>;
  let matchMediaMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    addEventListenerMock = vi.fn();
    removeEventListenerMock = vi.fn();
    matchMediaMock = vi.fn();

    // Mock window event listeners
    Object.defineProperty(window, "addEventListener", {
      writable: true,
      value: addEventListenerMock,
    });
    Object.defineProperty(window, "removeEventListener", {
      writable: true,
      value: removeEventListenerMock,
    });

    // Mock matchMedia
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: matchMediaMock.mockReturnValue({
        matches: false,
        addListener: vi.fn(),
        removeListener: vi.fn(),
      }),
    });

    // Mock navigator.onLine
    Object.defineProperty(navigator, "onLine", {
      writable: true,
      value: true,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should initialize with correct default values", () => {
    const { result } = renderHook(() => usePWA());

    expect(result.current.canInstall).toBe(false);
    expect(result.current.isInstalled).toBe(false);
    expect(result.current.isOffline).toBe(false);
  });

  it("should detect installed app from display-mode", () => {
    matchMediaMock.mockReturnValue({
      matches: true, // standalone mode
      addListener: vi.fn(),
      removeListener: vi.fn(),
    });

    const { result } = renderHook(() => usePWA());
    expect(result.current.isInstalled).toBe(true);
  });

  it("should handle beforeinstallprompt event", async () => {
    let capturedHandler: EventListener | null = null;
    addEventListenerMock.mockImplementation((event: string, handler: EventListener) => {
      if (event === "beforeinstallprompt") {
        capturedHandler = handler;
      }
    });

    const { result } = renderHook(() => usePWA());

    // Simulate beforeinstallprompt event
    const mockEvent = {
      preventDefault: vi.fn(),
      prompt: vi.fn().mockResolvedValue(undefined),
      userChoice: Promise.resolve({ outcome: "accepted" }),
    } as unknown as Event;

    act(() => {
      if (capturedHandler) {
        capturedHandler(mockEvent);
      }
    });

    await waitFor(() => {
      expect(result.current.canInstall).toBe(true);
    });
  });

  it("should handle appinstalled event", async () => {
    let capturedHandler: EventListener | null = null;
    addEventListenerMock.mockImplementation((event: string, handler: EventListener) => {
      if (event === "appinstalled") {
        capturedHandler = handler;
      }
    });

    // First trigger beforeinstallprompt to set canInstall
    let promptHandler: EventListener | null = null;
    addEventListenerMock.mockImplementation((event: string, handler: EventListener) => {
      if (event === "beforeinstallprompt") {
        promptHandler = handler;
      }
      if (event === "appinstalled") {
        capturedHandler = handler;
      }
    });

    const { result } = renderHook(() => usePWA());

    // Trigger beforeinstallprompt
    const mockPromptEvent = {
      preventDefault: vi.fn(),
      prompt: vi.fn().mockResolvedValue(undefined),
      userChoice: Promise.resolve({ outcome: "accepted" }),
    } as unknown as Event;

    act(() => {
      if (promptHandler) {
        promptHandler(mockPromptEvent);
      }
    });

    // Then trigger appinstalled
    act(() => {
      if (capturedHandler) {
        capturedHandler(new Event("appinstalled"));
      }
    });

    await waitFor(() => {
      expect(result.current.isInstalled).toBe(true);
      expect(result.current.canInstall).toBe(false);
    });
  });

  it("should handle online/offline events", async () => {
    let onlineHandler: EventListener | null = null;
    let offlineHandler: EventListener | null = null;

    addEventListenerMock.mockImplementation((event: string, handler: EventListener) => {
      if (event === "online") {
        onlineHandler = handler;
      }
      if (event === "offline") {
        offlineHandler = handler;
      }
    });

    // Start offline
    Object.defineProperty(navigator, "onLine", { writable: true, value: false });

    const { result } = renderHook(() => usePWA());
    expect(result.current.isOffline).toBe(true);

    // Simulate coming online
    act(() => {
      if (onlineHandler) {
        onlineHandler(new Event("online"));
      }
    });

    await waitFor(() => {
      expect(result.current.isOffline).toBe(false);
    });

    // Simulate going offline
    act(() => {
      if (offlineHandler) {
        offlineHandler(new Event("offline"));
      }
    });

    await waitFor(() => {
      expect(result.current.isOffline).toBe(true);
    });
  });

  it("should cleanup event listeners on unmount", () => {
    const { unmount } = renderHook(() => usePWA());
    unmount();

    expect(removeEventListenerMock).toHaveBeenCalledWith("beforeinstallprompt", expect.any(Function));
    expect(removeEventListenerMock).toHaveBeenCalledWith("appinstalled", expect.any(Function));
    expect(removeEventListenerMock).toHaveBeenCalledWith("online", expect.any(Function));
    expect(removeEventListenerMock).toHaveBeenCalledWith("offline", expect.any(Function));
  });
});
