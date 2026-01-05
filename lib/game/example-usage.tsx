/**
 * Ejemplos de uso del Game Service
 * 
 * Este archivo muestra diferentes formas de usar IGameService
 * No es parte de la aplicación, solo documentación de código
 */

import { IGameService, LocalGameService, Web3GameService } from './index';
import { GamePhase } from './types';

// ============================================
// Ejemplo 1: Uso básico con LocalGameService
// ============================================
export function Example1_BasicUsage() {
  const gameService: IGameService = new LocalGameService({
    chestCapacity: 10,
    isDev: true,
  });

  // Obtener estado
  const state = gameService.getState();
  console.log('Estado inicial:', state);

  // Registrar intentos
  gameService.recordAttempt('perfect'); // +1
  gameService.recordAttempt('good'); // +1
  gameService.recordAttempt('fail'); // 0

  // Verificar si puede intentar
  if (gameService.canAttempt()) {
    gameService.recordAttempt('perfect');
  }

  // Cuando el cofre esté lleno
  if (gameService.getState().phase === GamePhase.CHEST_FULL) {
    gameService.requestOpenChest();
  }
}

// ============================================
// Ejemplo 2: Uso con React Hook
// ============================================
export function Example2_ReactHook() {
  // En un componente React:
  /*
  import { useState, useEffect } from 'react';
  import { LocalGameService, IGameService } from '@/lib/game';

  function useGameService() {
    const [service] = useState(() => new LocalGameService({ isDev: true }));
    const [state, setState] = useState(service.getState());

    useEffect(() => {
      // Sincronizar estado cuando cambie
      setState(service.getState());
    }, [service]);

    return {
      service,
      state,
      recordAttempt: (result: 'perfect' | 'good' | 'fail') => {
        service.recordAttempt(result);
        setState(service.getState());
      },
      requestOpenChest: async () => {
        await service.requestOpenChest();
        setState(service.getState());
      },
    };
  }
  */
}

// ============================================
// Ejemplo 3: Intercambiar entre Local y Web3
// ============================================
export function Example3_SwitchServices() {
  const useWeb3 = false; // Cambiar a true cuando Web3 esté listo

  const gameService: IGameService = useWeb3
    ? new Web3GameService({
        chestCapacity: 10,
        // Configuración Web3 aquí
      })
    : new LocalGameService({
        chestCapacity: 10,
        isDev: true,
      });

  // El resto del código funciona igual gracias a IGameService
  return gameService;
}

// ============================================
// Ejemplo 4: Testing/Mocking
// ============================================
export function Example4_Testing() {
  // Crear un mock del servicio para tests
  const mockGameService: IGameService = {
    getState: () => ({
      phase: GamePhase.PLAYING,
      capturedCount: 5,
      chestCapacity: 10,
      isLocked: false,
      canAttempt: true,
    }),
    recordAttempt: (result) => {
      console.log('Mock: recordAttempt', result);
    },
    canAttempt: () => true,
    requestOpenChest: async () => {
      console.log('Mock: requestOpenChest');
    },
    resetChest: () => {
      console.log('Mock: resetChest');
    },
  };

  return mockGameService;
}


