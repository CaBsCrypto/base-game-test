/**
 * Tipos del dominio del juego
 * Define la máquina de estados y estructuras de datos del minijuego
 */

/**
 * Fases del juego según la máquina de estados
 */
export enum GamePhase {
  /** Estado inicial, listo para jugar */
  IDLE = 'IDLE',
  /** Jugando activamente */
  PLAYING = 'PLAYING',
  /** El cofre está lleno (10/10) y listo para abrir */
  CHEST_FULL = 'CHEST_FULL',
  /** Se solicitó abrir el cofre (local o Web3) */
  OPENING_REQUESTED = 'OPENING_REQUESTED',
  /** Esperando confirmación on-chain (solo Web3) */
  WAITING_ONCHAIN = 'WAITING_ONCHAIN',
  /** El reveal está listo para mostrarse */
  REVEAL_READY = 'REVEAL_READY',
  /** Error en alguna operación */
  ERROR = 'ERROR',
}

/**
 * Resultado de un intento en el minijuego
 */
export type AttemptResult = 'perfect' | 'good' | 'fail';

/**
 * Estado completo del juego
 */
export interface GameState {
  /** Fase actual del juego */
  phase: GamePhase;
  /** Contador de capturas en el cofre (0-10) */
  capturedCount: number;
  /** Capacidad máxima del cofre */
  chestCapacity: number;
  /** Si el cofre está bloqueado (lleno) */
  isLocked: boolean;
  /** Si se puede realizar un intento */
  canAttempt: boolean;
  /** Mensaje de error si phase === ERROR */
  errorMessage?: string;
}

/**
 * Configuración del servicio de juego
 */
export interface GameServiceConfig {
  /** Capacidad del cofre (default: 10) */
  chestCapacity?: number;
  /** Si está en modo desarrollo (permite reset) */
  isDev?: boolean;
}


