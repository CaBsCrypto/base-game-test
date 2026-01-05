/**
 * Interfaz del servicio de juego
 * 
 * Abstrae toda la lógica de progreso, cofre y futuras acciones Web3.
 * Permite intercambiar entre LocalGameService y Web3GameService sin
 * cambiar la UI ni la lógica del minijuego.
 */
import { GameState, AttemptResult } from './types';

export interface IGameService {
  /**
   * Obtiene el estado actual del juego
   */
  getState(): GameState;

  /**
   * Registra un intento del minijuego
   * @param result - Resultado del intento: 'perfect' | 'good' | 'fail'
   * 
   * Comportamiento:
   * - 'perfect' o 'good': suma +1 a capturedCount
   * - 'fail': no suma nada
   * - Actualiza automáticamente la fase si el cofre se llena
   */
  recordAttempt(result: AttemptResult): void;

  /**
   * Verifica si se puede realizar un intento
   * @returns true si el juego está en fase PLAYING y no está bloqueado
   */
  canAttempt(): boolean;

  /**
   * Solicita abrir el cofre
   * 
   * En LocalGameService: cambia fase a OPENING_REQUESTED (mock)
   * En Web3GameService: iniciará el flujo on-chain (approve → openChest → VRF)
   * 
   * @throws Error si el cofre no está lleno o hay un error en la operación
   */
  requestOpenChest(): Promise<void>;

  /**
   * Resetea el cofre (solo para desarrollo/testing)
   * 
   * @throws Error si no está en modo desarrollo
   */
  resetChest(): void;

  /**
   * Elimina botín del cofre (reduce capturedCount en 1)
   * 
   * Útil para testing o permitir al usuario "gastar" items
   * No puede reducir por debajo de 0
   */
  removeLoot(): void;
}

