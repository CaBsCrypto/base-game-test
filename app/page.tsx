/**
 * Página de ejemplo - Auto Heist Game
 * 
 * Demuestra cómo usar LocalGameService con el componente AutoHeistGame
 */
'use client';

import { useMemo } from 'react';
import { LocalGameService } from '@/lib/game';
import AutoHeistGame from '@/components/minigame/AutoHeistGame';

export default function HomePage() {
  // Crear instancia del servicio (singleton por página)
  // En producción, esto podría ir en un Context o store
  const gameService = useMemo(
    () =>
      new LocalGameService({
        chestCapacity: 10,
        isDev: process.env.NODE_ENV === 'development',
      }),
    []
  );

  return (
    <main className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 py-2 sm:py-4">
      <div className="container mx-auto px-2 sm:px-4 max-w-md h-screen flex flex-col">
        {/* Header compacto */}
        <div className="text-center mb-2 sm:mb-4 flex-shrink-0">
          <h1 className="text-xl sm:text-2xl font-black text-white mb-1">
            🎮 Auto Heist
          </h1>
        </div>
        {/* Juego ocupa el resto del espacio */}
        <div className="flex-1 flex flex-col justify-center">
          <AutoHeistGame gameService={gameService} />
        </div>
      </div>
    </main>
  );
}

