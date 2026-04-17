import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { Feedback } from "@/utils/feedback";

describe("Feedback utility", () => {
  let vibrateMock: ReturnType<typeof vi.fn>;
  let audioContextMock: {
    createOscillator: ReturnType<typeof vi.fn>;
    createGain: ReturnType<typeof vi.fn>;
    currentTime: number;
    destination: {};
  };

  beforeEach(() => {
    // Mock navigator.vibrate
    vibrateMock = vi.fn();
    Object.defineProperty(navigator, "vibrate", {
      writable: true,
      value: vibrateMock,
    });

    // Mock AudioContext
    const oscillatorMock = {
      frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
      type: "",
    };

    const gainNodeMock = {
      gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
      connect: vi.fn(),
    };

    audioContextMock = {
      createOscillator: vi.fn().mockReturnValue(oscillatorMock),
      createGain: vi.fn().mockReturnValue(gainNodeMock),
      currentTime: 0,
      destination: {},
    };

    Object.defineProperty(window, "AudioContext", {
      writable: true,
      value: vi.fn().mockReturnValue(audioContextMock),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("vibrate", () => {
    it("should call navigator.vibrate with default duration", () => {
      Feedback.vibrate();
      expect(vibrateMock).toHaveBeenCalledWith(50);
    });

    it("should call navigator.vibrate with custom pattern", () => {
      const pattern = [100, 50, 100];
      Feedback.vibrate(pattern);
      expect(vibrateMock).toHaveBeenCalledWith(pattern);
    });

    it("should return false when vibrate is not supported", () => {
      Object.defineProperty(navigator, "vibrate", {
        writable: true,
        value: undefined,
      });
      expect(Feedback.vibrate()).toBe(false);
    });

    it("should handle vibrate throwing an error", () => {
      vibrateMock.mockImplementation(() => {
        throw new Error("Vibrate error");
      });
      expect(Feedback.vibrate()).toBe(false);
    });
  });

  describe("success feedback", () => {
    it("should vibrate with success pattern", () => {
      Feedback.success(false); // without sound
      expect(vibrateMock).toHaveBeenCalledWith([50, 100, 50]);
    });

    it("should play success sound when requested", () => {
      Feedback.success(true);
      expect(vibrateMock).toHaveBeenCalled();
      expect(audioContextMock.createOscillator).toHaveBeenCalled();
    });
  });

  describe("error feedback", () => {
    it("should vibrate with error pattern", () => {
      Feedback.error(false);
      expect(vibrateMock).toHaveBeenCalledWith([100, 50, 100, 50, 100]);
    });

    it("should play error sound when requested", () => {
      Feedback.error(true);
      expect(vibrateMock).toHaveBeenCalled();
      expect(audioContextMock.createOscillator).toHaveBeenCalled();
    });
  });

  describe("warning feedback", () => {
    it("should vibrate with warning pattern", () => {
      Feedback.warning(false);
      expect(vibrateMock).toHaveBeenCalledWith([100, 50, 100]);
    });
  });

  describe("tap feedback", () => {
    it("should vibrate with light tap", () => {
      Feedback.tap();
      expect(vibrateMock).toHaveBeenCalledWith(50);
    });
  });

  describe("feature detection", () => {
    it("should detect haptics support", () => {
      expect(Feedback.supportsHaptics()).toBe(true);

      Object.defineProperty(navigator, "vibrate", {
        writable: true,
        value: undefined,
      });
      expect(Feedback.supportsHaptics()).toBe(false);
    });

    it("should detect audio support", () => {
      expect(Feedback.supportsAudio()).toBe(true);

      Object.defineProperty(window, "AudioContext", {
        writable: true,
        value: undefined,
      });
      expect(Feedback.supportsAudio()).toBe(false);
    });
  });

  describe("initAudio", () => {
    it("should create AudioContext on user interaction", () => {
      Feedback.initAudio();
      expect(window.AudioContext).toHaveBeenCalled();
    });

    it("should not create multiple AudioContexts", () => {
      Feedback.initAudio();
      Feedback.initAudio();
      expect(window.AudioContext).toHaveBeenCalledTimes(1);
    });
  });
});
