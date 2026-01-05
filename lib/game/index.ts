/**
 * Exportaciones del módulo de juego
 * 
 * Punto de entrada único para importar tipos, servicios e interfaces
 */

// Tipos
export * from './types';

// Interfaz
export type { IGameService } from './IGameService';

// Implementaciones
export { LocalGameService } from './LocalGameService';
export { Web3GameService } from './Web3GameService';

// Eventos
export { emitGameEvent, GameEventType } from './gameEvents';

