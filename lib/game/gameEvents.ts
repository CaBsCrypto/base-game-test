/**
 * Sistema de eventos internos del juego
 * 
 * Emite eventos para logging y futura integración con analytics.
 * Por ahora usa console.log, pero puede extenderse a un event bus.
 */

export enum GameEventType {
  /** Se realizó un intento en el minijuego */
  MINIGAME_ATTEMPT = 'MINIGAME_ATTEMPT',
  /** El intento fue exitoso (perfect o good) */
  MINIGAME_SUCCESS = 'MINIGAME_SUCCESS',
  /** El cofre se llenó (alcanzó la capacidad máxima) */
  CHEST_FULL = 'CHEST_FULL',
  /** Se solicitó abrir el cofre */
  CHEST_OPEN_REQUESTED = 'CHEST_OPEN_REQUESTED',
  /** Error en alguna operación */
  GAME_ERROR = 'GAME_ERROR',
}

export interface GameEvent {
  type: GameEventType;
  timestamp: number;
  data?: Record<string, unknown>;
}

/**
 * Emite un evento del juego
 * Por ahora solo hace console.log, pero puede extenderse
 */
export function emitGameEvent(
  type: GameEventType,
  data?: Record<string, unknown>
): void {
  const event: GameEvent = {
    type,
    timestamp: Date.now(),
    data,
  };

  // Por ahora solo logging, pero puede conectarse a un event bus
  console.log('[GameEvent]', event);

  // TODO: Integrar con event bus o analytics si es necesario
  // eventBus.emit(type, event);
}


