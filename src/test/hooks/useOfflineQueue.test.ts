import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { useOfflineQueue } from "@/hooks/useOfflineQueue";

// Mock supabase
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => ({ eq: vi.fn(() => ({ maybeSingle: vi.fn() })) })),
      insert: vi.fn(() => ({ error: null })),
    })),
  },
}));

// Mock sonner toast
vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

describe("useOfflineQueue", () => {
  let indexedDBMock: {
    open: ReturnType<typeof vi.fn>;
    databases: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    // Mock IndexedDB
    const mockTransaction = {
      objectStore: vi.fn(() => ({
        add: vi.fn(() => ({ onsuccess: null, onerror: null })),
        get: vi.fn(() => ({ onsuccess: null, onerror: null })),
        put: vi.fn(() => ({ onsuccess: null, onerror: null })),
        index: vi.fn(() => ({
          count: vi.fn(() => ({ onsuccess: null, onerror: null })),
          getAll: vi.fn(() => ({ onsuccess: null, onerror: null })),
        })),
      })),
      oncomplete: null,
      onerror: null,
    };

    const mockDB = {
      transaction: vi.fn(() => mockTransaction),
      objectStoreNames: { contains: vi.fn() },
      createObjectStore: vi.fn(() => ({
        createIndex: vi.fn(),
      })),
    };

    const mockOpenRequest = {
      result: mockDB,
      onsuccess: null,
      onerror: null,
      onupgradeneeded: null,
    };

    indexedDBMock = {
      open: vi.fn(() => mockOpenRequest),
      databases: vi.fn(),
    };

    Object.defineProperty(window, "indexedDB", {
      writable: true,
      value: indexedDBMock,
    });

    // Mock IDBKeyRange
    Object.defineProperty(window, "IDBKeyRange", {
      writable: true,
      value: {
        only: vi.fn((val: number) => val),
      },
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should initialize with zero pending count", () => {
    const { result } = renderHook(() => useOfflineQueue());
    expect(result.current.pendingCount).toBe(0);
    expect(result.current.isSyncing).toBe(false);
  });

  it("should provide queueDistribution function", () => {
    const { result } = renderHook(() => useOfflineQueue());
    expect(typeof result.current.queueDistribution).toBe("function");
  });

  it("should provide syncPending function", () => {
    const { result } = renderHook(() => useOfflineQueue());
    expect(typeof result.current.syncPending).toBe("function");
  });

  it("should provide checkDuplicate function", () => {
    const { result } = renderHook(() => useOfflineQueue());
    expect(typeof result.current.checkDuplicate).toBe("function");
  });

  it("should provide getPendingDistributions function", () => {
    const { result } = renderHook(() => useOfflineQueue());
    expect(typeof result.current.getPendingDistributions).toBe("function");
  });

  it("should return empty array when IndexedDB is not available", async () => {
    Object.defineProperty(window, "indexedDB", {
      writable: true,
      value: undefined,
    });

    const { result } = renderHook(() => useOfflineQueue());
    const pending = await result.current.getPendingDistributions();
    expect(pending).toEqual([]);
  });
});
