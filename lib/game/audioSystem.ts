/**
 * Sistema de audio simple para el minijuego
 * 
 * Usa Web Audio API para generar sonidos procedurales
 * sin necesidad de archivos de audio externos.
 */

class AudioSystem {
  private audioContext: AudioContext | null = null;
  private isEnabled: boolean = true;

  constructor() {
    // Inicializar AudioContext solo cuando sea necesario (requiere interacción del usuario)
    if (typeof window !== 'undefined') {
      try {
        this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      } catch (e) {
        console.warn('Web Audio API no disponible:', e);
        this.isEnabled = false;
      }
    }
  }

  /**
   * Inicializa el contexto de audio (debe llamarse después de una interacción del usuario)
   */
  init(): void {
    if (!this.audioContext || this.audioContext.state === 'running') {
      return;
    }

    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }
  }

  /**
   * Genera un sonido confirmatorio (perfect)
   */
  playPerfect(): void {
    this.playTone(800, 0.1, 0.15); // Frecuencia alta, corto, suave
  }

  /**
   * Genera un sonido neutro (good)
   */
  playGood(): void {
    this.playTone(600, 0.08, 0.1); // Frecuencia media, más corto
  }

  /**
   * Genera un sonido seco (fail)
   */
  playFail(): void {
    this.playTone(300, 0.05, 0.08); // Frecuencia baja, muy corto
  }

  /**
   * Genera un tono procedural
   */
  private playTone(frequency: number, duration: number, volume: number): void {
    if (!this.audioContext || !this.isEnabled) {
      return;
    }

    try {
      const oscillator = this.audioContext.createOscillator();
      const gainNode = this.audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(this.audioContext.destination);

      oscillator.frequency.value = frequency;
      oscillator.type = 'sine';

      // Envelope ADSR simple
      const now = this.audioContext.currentTime;
      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(volume, now + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + duration);

      oscillator.start(now);
      oscillator.stop(now + duration);
    } catch (e) {
      // Silenciar errores de audio
      console.warn('Error al reproducir sonido:', e);
    }
  }

  /**
   * Habilita/deshabilita el audio
   */
  setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
  }
}

// Singleton del sistema de audio
export const audioSystem = new AudioSystem();


