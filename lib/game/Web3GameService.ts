/**
 * Web3GameService - Stub para futura integración Web3
 * 
 * Implementa la misma interfaz IGameService pero con TODOs claros
 * para las operaciones on-chain:
 * - approve/permit token
 * - openChest transaction
 * - VRF wait
 * - reveal result
 * 
 * IMPORTANTE: Esta implementación NO es funcional todavía.
 * Lanza errores "Not implemented" para evitar uso accidental.
 */
import { IGameService } from './IGameService';
import {
  GameState,
  GamePhase,
  AttemptResult,
  GameServiceConfig,
} from './types';
import { emitGameEvent, GameEventType } from './gameEvents';

export class Web3GameService implements IGameService {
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

    // Advertencia en consola si se instancia accidentalmente
    console.warn(
      '[Web3GameService] Esta implementación es un STUB. ' +
        'Las operaciones Web3 no están implementadas todavía.'
    );
  }

  getState(): GameState {
    return { ...this.state };
  }

  recordAttempt(result: AttemptResult): void {
    // Por ahora, la lógica local es igual
    // En el futuro podría sincronizar con un contrato si es necesario
    emitGameEvent(GameEventType.MINIGAME_ATTEMPT, { result });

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

      if (newCount >= this.config.chestCapacity) {
        this.state.isLocked = true;
        this.state.canAttempt = false;
        this.state.phase = GamePhase.CHEST_FULL;
        emitGameEvent(GameEventType.CHEST_FULL, {
          capturedCount: newCount,
        });
      } else {
        if (this.state.phase === GamePhase.IDLE) {
          this.state.phase = GamePhase.PLAYING;
        }
      }
    }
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

    // TODO: Implementar flujo Web3 completo:
    // 1. Verificar que el wallet esté conectado
    //    - Usar OnchainKit/connectKit para obtener account
    //    - Si no hay wallet, lanzar error o mostrar modal de conexión
    //
    // 2. Verificar/approve token si es necesario
    //    - Verificar balance del token requerido
    //    - Si necesita approve, llamar a contract.approve() o usar permit
    //    - Esperar confirmación de la transacción
    //
    // 3. Llamar a openChest en el contrato
    //    - contract.openChest() con los parámetros necesarios
    //    - Esperar confirmación de la transacción
    //    - Actualizar fase a WAITING_ONCHAIN
    //
    // 4. Esperar VRF (si aplica)
    //    - Polling o escuchar evento del contrato
    //    - Esperar a que Chainlink VRF complete
    //
    // 5. Obtener resultado del reveal
    //    - Llamar a contract.getRevealResult() o escuchar evento
    //    - Actualizar fase a REVEAL_READY
    //    - Resetear capturedCount a 0

    throw new Error(
      'Web3GameService.requestOpenChest() no está implementado todavía. ' +
        'Usa LocalGameService para desarrollo local.'
    );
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

    console.log('[Web3GameService] Cofre reseteado (stub)');
  }

  removeLoot(): void {
    // TODO: En Web3, esto podría requerir una transacción on-chain
    // Por ahora, solo lanzar error
    throw new Error(
      'Web3GameService.removeLoot() no está implementado todavía. ' +
        'Usa LocalGameService para desarrollo local.'
    );
  }
}

