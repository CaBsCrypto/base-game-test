/**
 * LocalGameService - Implementación local del servicio de juego
 * 
 * Maneja toda la lógica del juego sin Web3:
 * - capturedCount local
 * - chestCapacity = 10
 * - Máquina de estados simple
 * 
 * Esta es la implementación V1 que funciona 100% local.
 */
import { IGameService } from './IGameService';
import {
  GameState,
  GamePhase,
  AttemptResult,
  GameServiceConfig,
} from './types';
import { emitGameEvent, GameEventType } from './gameEvents';

export class LocalGameService implements IGameService {
  private state: GameState;
  private config: Required<GameServiceConfig>;

  constructor(config: GameServiceConfig = {}) {
    this.config = {
      chestCapacity: config.chestCapacity ?? 10,
      isDev: config.isDev ?? false,
    };

    this.state = {
      phase: GamePhase.IDLE,
      capturedCount: 0,
      chestCapacity: this.config.chestCapacity,
      isLocked: false,
      canAttempt: true,
    };
  }

  getState(): GameState {
    return { ...this.state };
  }

  recordAttempt(result: AttemptResult): void {
    emitGameEvent(GameEventType.MINIGAME_ATTEMPT, { result });

    // Solo 'perfect' y 'good' suman al cofre
    if (result === 'perfect' || result === 'good') {
      const newCount = Math.min(
        this.state.capturedCount + 1,
        this.config.chestCapacity
      );

      this.state.capturedCount = newCount;
      emitGameEvent(GameEventType.MINIGAME_SUCCESS, {
        result,
        capturedCount: newCount,
      });

      // Si el cofre se llena, cambiar fase a CHEST_FULL
      if (newCount >= this.config.chestCapacity) {
        this.state.isLocked = true;
        this.state.canAttempt = false;
        this.state.phase = GamePhase.CHEST_FULL;
        emitGameEvent(GameEventType.CHEST_FULL, {
          capturedCount: newCount,
        });
      } else {
        // Asegurar que estamos en fase PLAYING si no está lleno
        if (this.state.phase === GamePhase.IDLE) {
          this.state.phase = GamePhase.PLAYING;
        }
      }
    }
    // 'fail' no hace nada, pero el intento se registró
  }

  canAttempt(): boolean {
    return (
      this.state.canAttempt &&
      !this.state.isLocked &&
      this.state.phase !== GamePhase.OPENING_REQUESTED &&
      this.state.phase !== GamePhase.WAITING_ONCHAIN &&
      this.state.phase !== GamePhase.REVEAL_READY
    );
  }

  async requestOpenChest(): Promise<void> {
    if (!this.state.isLocked || this.state.capturedCount < this.config.chestCapacity) {
      throw new Error('El cofre no está lleno. No se puede abrir.');
    }

    if (this.state.phase !== GamePhase.CHEST_FULL) {
      throw new Error(`No se puede abrir el cofre en fase: ${this.state.phase}`);
    }

    // Por ahora solo cambiamos la fase a OPENING_REQUESTED
    // En el futuro, aquí se integraría la lógica de reveal
    this.state.phase = GamePhase.OPENING_REQUESTED;
    emitGameEvent(GameEventType.CHEST_OPEN_REQUESTED, {
      capturedCount: this.state.capturedCount,
    });

    // Simulamos una pequeña demora (mock de operación async)
    await new Promise((resolve) => setTimeout(resolve, 100));

    // TODO: En el futuro, aquí se procesaría el reveal del cofre
    // Por ahora solo queda en OPENING_REQUESTED
  }

  resetChest(): void {
    if (!this.config.isDev) {
      throw new Error('resetChest() solo está disponible en modo desarrollo');
    }

    this.state = {
      phase: GamePhase.IDLE,
      capturedCount: 0,
      chestCapacity: this.config.chestCapacity,
      isLocked: false,
      canAttempt: true,
    };

    console.log('[LocalGameService] Cofre reseteado');
  }

  removeLoot(): void {
    if (this.state.capturedCount > 0) {
      const newCount = this.state.capturedCount - 1;
      this.state.capturedCount = newCount;

      // Si el cofre estaba lleno y ahora no lo está, desbloquear
      if (this.state.isLocked && newCount < this.config.chestCapacity) {
        this.state.isLocked = false;
        this.state.canAttempt = true;
        this.state.phase = GamePhase.PLAYING;
      }

      emitGameEvent(GameEventType.MINIGAME_ATTEMPT, {
        action: 'removeLoot',
        capturedCount: newCount,
      });

      console.log('[LocalGameService] Botín eliminado. Nuevo count:', newCount);
    }
  }
}

