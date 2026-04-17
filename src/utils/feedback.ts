// Haptics and Audio feedback utilities for mobile PWA experience

export class Feedback {
  private static audioContext: AudioContext | null = null;

  // Vibration patterns (in milliseconds)
  static readonly VIBRATE_SUCCESS = [50, 100, 50];
  static readonly VIBRATE_ERROR = [100, 50, 100, 50, 100];
  static readonly VIBRATE_WARNING = [100, 50, 100];
  static readonly VIBRATE_LIGHT = 50;

  /**
   * Trigger vibration feedback
   * @param pattern Vibration pattern or duration
   */
  static vibrate(pattern: number | number[] = this.VIBRATE_LIGHT): boolean {
    if (!('vibrate' in navigator)) {
      return false;
    }
    try {
      navigator.vibrate(pattern);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Success feedback (vibration + optional sound)
   */
  static success(withSound = true): void {
    this.vibrate(this.VIBRATE_SUCCESS);
    if (withSound) {
      this.playSuccessSound();
    }
  }

  /**
   * Error feedback (vibration + optional sound)
   */
  static error(withSound = true): void {
    this.vibrate(this.VIBRATE_ERROR);
    if (withSound) {
      this.playErrorSound();
    }
  }

  /**
   * Warning feedback
   */
  static warning(withSound = true): void {
    this.vibrate(this.VIBRATE_WARNING);
    if (withSound) {
      this.playWarningSound();
    }
  }

  /**
   * Light tap feedback (for UI interactions)
   */
  static tap(): void {
    this.vibrate(this.VIBRATE_LIGHT);
  }

  /**
   * Initialize audio context (must be called after user interaction)
   */
  static initAudio(): void {
    if (!this.audioContext && 'AudioContext' in window) {
      this.audioContext = new AudioContext();
    }
  }

  /**
   * Play success sound (pleasant chime)
   */
  static playSuccessSound(): void {
    this.initAudio();
    if (!this.audioContext) return;

    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    // Success chime: ascending notes
    oscillator.frequency.setValueAtTime(523.25, this.audioContext.currentTime); // C5
    oscillator.frequency.setValueAtTime(659.25, this.audioContext.currentTime + 0.1); // E5
    oscillator.frequency.setValueAtTime(783.99, this.audioContext.currentTime + 0.2); // G5

    gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.5);

    oscillator.start(this.audioContext.currentTime);
    oscillator.stop(this.audioContext.currentTime + 0.5);
  }

  /**
   * Play error sound (low buzz)
   */
  static playErrorSound(): void {
    this.initAudio();
    if (!this.audioContext) return;

    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    // Error buzz: low descending
    oscillator.type = 'sawtooth';
    oscillator.frequency.setValueAtTime(200, this.audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(100, this.audioContext.currentTime + 0.3);

    gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.3);

    oscillator.start(this.audioContext.currentTime);
    oscillator.stop(this.audioContext.currentTime + 0.3);
  }

  /**
   * Play warning sound
   */
  static playWarningSound(): void {
    this.initAudio();
    if (!this.audioContext) return;

    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    // Warning: two-tone beep
    oscillator.type = 'square';
    oscillator.frequency.setValueAtTime(440, this.audioContext.currentTime);
    oscillator.frequency.setValueAtTime(0, this.audioContext.currentTime + 0.15);
    oscillator.frequency.setValueAtTime(440, this.audioContext.currentTime + 0.2);

    gainNode.gain.setValueAtTime(0.2, this.audioContext.currentTime);
    gainNode.gain.setValueAtTime(0, this.audioContext.currentTime + 0.15);
    gainNode.gain.setValueAtTime(0.2, this.audioContext.currentTime + 0.2);
    gainNode.gain.setValueAtTime(0, this.audioContext.currentTime + 0.35);

    oscillator.start(this.audioContext.currentTime);
    oscillator.stop(this.audioContext.currentTime + 0.35);
  }

  /**
   * Check if device supports haptics
   */
  static supportsHaptics(): boolean {
    return 'vibrate' in navigator;
  }

  /**
   * Check if device supports audio
   */
  static supportsAudio(): boolean {
    return 'AudioContext' in window || 'webkitAudioContext' in window;
  }
}

// Convenience hook for components
export const useFeedback = () => {
  return {
    success: () => Feedback.success(),
    error: () => Feedback.error(),
    warning: () => Feedback.warning(),
    tap: () => Feedback.tap(),
    vibrate: (pattern?: number | number[]) => Feedback.vibrate(pattern),
    supportsHaptics: Feedback.supportsHaptics(),
    supportsAudio: Feedback.supportsAudio(),
  };
};
