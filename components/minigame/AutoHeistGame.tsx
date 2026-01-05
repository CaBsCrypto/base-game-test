/**
 * AutoHeistGame - Componente del minijuego Auto Heist (Skill-based)
 * 
 * MEJORAS DE ENGAGEMENT Y GAME FEEL:
 * - Feedback visual inmediato (<150ms) en cada click
 * - Sistema de audio procedural
 * - Presets de dificultad (easy/normal/hard)
 * - Animaciones mejoradas (pulse, glow, shake)
 * - Texto flotante con fade + slide
 * - Integración completa con cofre local
 * 
 * Integrado con IGameService para abstraer la lógica del juego.
 */
'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { IGameService } from '@/lib/game';
import { GamePhase, AttemptResult } from '@/lib/game/types';
import { DifficultyPreset, DIFFICULTY_PRESETS, getDifficultyConfig } from '@/lib/game/difficulty';
import { FEEDBACK_CONFIG } from '@/lib/game/feedbackConfig';
import { audioSystem } from '@/lib/game/audioSystem';

interface AutoHeistGameProps {
  /** Servicio de juego inyectado (LocalGameService o Web3GameService) */
  gameService: IGameService;
}

// Configuración base del minijuego
const GAME_CONFIG_BASE = {
  // Duración base del ciclo (ms) - se ajustará según dificultad
  cycleDurationBase: 1200,
  // Zona perfecta base - se ajustará según dificultad
  perfectZoneCenter: 50, // Centro en 50%
  // Altura del área de juego (móvil vertical)
  gameAreaHeight: '70vh',
  // Límite de tiempo para seleccionar (ms)
  timeLimit: 5000, // 5 segundos
} as const;

export default function AutoHeistGame({ gameService }: AutoHeistGameProps) {
  const [gameState, setGameState] = useState(gameService.getState());
  const [isOpening, setIsOpening] = useState(false);
  
  // Estado del minijuego
  const [carPosition, setCarPosition] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [lastResult, setLastResult] = useState<AttemptResult | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [combo, setCombo] = useState(0);
  const [perfectStreak, setPerfectStreak] = useState(0);
  const [multiplier, setMultiplier] = useState(1);
  const [showStartModal, setShowStartModal] = useState(true);
  const [carRotation, setCarRotation] = useState(0);
  const [carScale, setCarScale] = useState(1);
  
  // Dificultad
  const [difficulty, setDifficulty] = useState<DifficultyPreset>('normal');
  const difficultyConfig = getDifficultyConfig(difficulty);
  
  // Configuración dinámica por ronda
  const [currentCycleDuration, setCurrentCycleDuration] = useState<number>(GAME_CONFIG_BASE.cycleDurationBase);
  const [currentPerfectZone, setCurrentPerfectZone] = useState<{ start: number; end: number }>({ start: 47, end: 53 });
  const [currentGoodZone, setCurrentGoodZone] = useState<{ start: number; end: number }>({ start: 40, end: 60 });
  const [roundNumber, setRoundNumber] = useState(0);
  const [hasTimedOut, setHasTimedOut] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState<number>(GAME_CONFIG_BASE.timeLimit);
  
  // Feedback visual
  const [zoneFlash, setZoneFlash] = useState<{ type: 'perfect' | 'good' | 'fail' | null; active: boolean }>({ type: null, active: false });
  const [carShake, setCarShake] = useState(false);
  const [floatingText, setFloatingText] = useState<{ text: string; type: AttemptResult; active: boolean } | null>(null);
  const [perfectZonePulse, setPerfectZonePulse] = useState(1);
  const [zoneDarken, setZoneDarken] = useState(false);
  
  const timeoutRef = useRef<NodeJS.Timeout>();
  const animationRef = useRef<number>();
  const startTimeRef = useRef<number>(0);
  const gameAreaRef = useRef<HTMLDivElement>(null);
  const pulseAnimationRef = useRef<number>();
  const currentCycleDurationRef = useRef<number>(GAME_CONFIG_BASE.cycleDurationBase);
  const currentGoodZoneRef = useRef<{ start: number; end: number }>({ start: 40, end: 60 });
  const currentPerfectZoneRef = useRef<{ start: number; end: number }>({ start: 47, end: 53 });
  const isRunningRef = useRef<boolean>(false);
  const handleResultRef = useRef<((result: AttemptResult, position: number, isTimeout?: boolean) => void) | null>(null);

  // Inicializar audio en primera interacción
  useEffect(() => {
    const initAudio = () => {
      audioSystem.init();
      document.removeEventListener('click', initAudio);
      document.removeEventListener('touchstart', initAudio);
    };
    document.addEventListener('click', initAudio, { once: true });
    document.addEventListener('touchstart', initAudio, { once: true });
  }, []);

  // Sincronizar estado del servicio
  const updateState = useCallback(() => {
    setGameState(gameService.getState());
  }, [gameService]);

  useEffect(() => {
    updateState();
  }, [updateState]);

  // Detener el minijuego
  const stopGame = useCallback(() => {
    isRunningRef.current = false;
    setIsRunning(false);
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
  }, []);

  // Generar configuración de ronda basada en dificultad
  const generateRoundConfig = useCallback(() => {
    setRoundNumber((prev) => prev + 1);
    
    // Velocidad según dificultad
    const baseDuration = GAME_CONFIG_BASE.cycleDurationBase / difficultyConfig.speedMultiplier;
    const speedVariation = (Math.random() - 0.5) * 0.3; // ±15% de variación
    const newCycleDuration = Math.max(600, Math.min(2000, baseDuration * (1 + speedVariation)));
    setCurrentCycleDuration(newCycleDuration);
    currentCycleDurationRef.current = newCycleDuration;

    // Zonas según dificultad
    const perfectCenter = GAME_CONFIG_BASE.perfectZoneCenter + (Math.random() - 0.5) * 10; // ±5%
    const perfectWidth = (difficultyConfig.perfectZoneWidthPercent / 100) * 100;
    const perfectStart = Math.max(20, Math.min(80, perfectCenter - perfectWidth / 2));
    const perfectEnd = Math.max(20, Math.min(80, perfectCenter + perfectWidth / 2));
    const perfectZone = { start: perfectStart, end: perfectEnd };
    setCurrentPerfectZone(perfectZone);
    currentPerfectZoneRef.current = perfectZone;

    const goodWidth = (difficultyConfig.goodZoneWidthPercent / 100) * 100;
    const goodStart = Math.max(10, Math.min(90, perfectCenter - goodWidth / 2));
    const goodEnd = Math.max(10, Math.min(90, perfectCenter + goodWidth / 2));
    const goodZone = { start: goodStart, end: goodEnd };
    setCurrentGoodZone(goodZone);
    currentGoodZoneRef.current = goodZone;
  }, [difficultyConfig]);

  // Animación de pulse para zona perfecta (siempre activa para que "respire")
  useEffect(() => {
    const startTime = Date.now();
    let isActive = true;
    
    const animatePulse = () => {
      if (!isActive) return;
      
      const elapsed = Date.now() - startTime;
      const progress = (elapsed % FEEDBACK_CONFIG.perfectZonePulseDuration) / FEEDBACK_CONFIG.perfectZonePulseDuration;
      const scale = FEEDBACK_CONFIG.perfectZonePulseScaleMin + 
        (FEEDBACK_CONFIG.perfectZonePulseScaleMax - FEEDBACK_CONFIG.perfectZonePulseScaleMin) * 
        (0.5 + 0.5 * Math.sin(progress * Math.PI * 2));
      setPerfectZonePulse(scale);
      
      pulseAnimationRef.current = requestAnimationFrame(animatePulse);
    };
    
    pulseAnimationRef.current = requestAnimationFrame(animatePulse);
    
    return () => {
      isActive = false;
      if (pulseAnimationRef.current) {
        cancelAnimationFrame(pulseAnimationRef.current);
      }
    };
  }, []); // Siempre activo, no depende de isRunning

  // Iniciar el minijuego
  const startGame = useCallback(() => {
    if (!gameService.canAttempt()) {
      return;
    }

    setShowStartModal(false);
    generateRoundConfig();

    setIsRunning(true);
    isRunningRef.current = true;
    setLastResult(null);
    setShowResult(false);
    setHasTimedOut(false);
    setTimeRemaining(GAME_CONFIG_BASE.timeLimit);
    setCarPosition(0);
    setCarRotation(0);
    setCarScale(1);
    setZoneFlash({ type: null, active: false });
    setCarShake(false);
    setFloatingText(null);
    setZoneDarken(false);
    startTimeRef.current = Date.now();

    // Timer de 5 segundos
    const startTime = Date.now();
    const updateTimer = () => {
      if (!isRunningRef.current) return;
      
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, GAME_CONFIG_BASE.timeLimit - elapsed);
      setTimeRemaining(remaining);

      if (remaining <= 0) {
        setHasTimedOut(true);
        isRunningRef.current = false;
        setIsRunning(false);
        stopGame();
        if (handleResultRef.current) {
          handleResultRef.current('fail', carPosition, true);
        }
      } else {
        timeoutRef.current = setTimeout(updateTimer, 50);
      }
    };
    timeoutRef.current = setTimeout(updateTimer, 50);

    // Animación del auto
    const animate = () => {
      if (!gameService.canAttempt() || !isRunningRef.current) {
        isRunningRef.current = false;
        setIsRunning(false);
        return;
      }

      const elapsed = Date.now() - startTimeRef.current;
      const cycleDuration = currentCycleDurationRef.current;
      const progress = (elapsed % cycleDuration) / cycleDuration;
      
      const easedProgress = FEEDBACK_CONFIG.easeInOut(progress);
      const newPosition = easedProgress * 100;
      setCarPosition(Math.min(newPosition, 100));

      // Efectos dinámicos
      const speed = 1 - Math.abs(progress - 0.5) * 2;
      const rotation = speed * 6 * Math.sin(progress * Math.PI * 3);
      setCarRotation(rotation);

      const goodZone = currentGoodZoneRef.current;
      const isInZone = newPosition >= goodZone.start && newPosition <= goodZone.end;
      const scale = isInZone 
        ? 1 + Math.sin(progress * Math.PI * 8) * 0.06
        : 1 + Math.sin(progress * Math.PI * 4) * 0.03;
      setCarScale(scale);

      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);
  }, [gameService, generateRoundConfig, stopGame, carPosition]);

  // Calcular resultado
  const calculateResult = useCallback((position: number): AttemptResult => {
    const margin = 1;
    const perfectZone = currentPerfectZoneRef.current;
    const goodZone = currentGoodZoneRef.current;
    
    if (
      position >= (perfectZone.start - margin) &&
      position <= (perfectZone.end + margin)
    ) {
      return 'perfect';
    } else if (
      position >= (goodZone.start - margin) &&
      position <= (goodZone.end + margin)
    ) {
      return 'good';
    } else {
      return 'fail';
    }
  }, []);

  // Manejar resultado con feedback inmediato
  const handleResult = useCallback((result: AttemptResult, position: number, isTimeout = false) => {
    // Feedback visual INMEDIATO (<150ms) - usar requestAnimationFrame para máxima responsividad
    if (result === 'perfect') {
      // Flash verde - inmediato
      requestAnimationFrame(() => {
        setZoneFlash({ type: 'perfect', active: true });
        setTimeout(() => setZoneFlash({ type: null, active: false }), FEEDBACK_CONFIG.zoneFlashDuration);
      });
      
      // Shake del auto - inmediato
      requestAnimationFrame(() => {
        setCarShake(true);
        setTimeout(() => setCarShake(false), FEEDBACK_CONFIG.carShakeDuration);
      });
      
      // Texto flotante - inmediato
      requestAnimationFrame(() => {
        setFloatingText({ text: 'PERFECT!', type: 'perfect', active: true });
        setTimeout(() => setFloatingText(null), FEEDBACK_CONFIG.floatingTextDuration);
      });
      
      // Audio - inmediato
      requestAnimationFrame(() => {
        audioSystem.playPerfect();
      });
      
      // Combo
      const newPerfectStreak = perfectStreak + 1;
      setPerfectStreak(newPerfectStreak);
      setCombo((prev) => prev + 1);
      
      if (newPerfectStreak >= 5) {
        setMultiplier(2);
      }
      
      // Registrar (x2 si hay multiplicador)
      if (multiplier === 2) {
        gameService.recordAttempt('perfect');
        gameService.recordAttempt('perfect');
      } else {
        gameService.recordAttempt('perfect');
      }
    } else if (result === 'good') {
      // Flash azul suave - inmediato
      requestAnimationFrame(() => {
        setZoneFlash({ type: 'good', active: true });
        setTimeout(() => setZoneFlash({ type: null, active: false }), FEEDBACK_CONFIG.zoneFlashDuration);
      });
      
      // Texto flotante - inmediato
      requestAnimationFrame(() => {
        setFloatingText({ text: 'GOOD!', type: 'good', active: true });
        setTimeout(() => setFloatingText(null), FEEDBACK_CONFIG.floatingTextDuration);
      });
      
      // Audio - inmediato
      requestAnimationFrame(() => {
        audioSystem.playGood();
      });
      
      // Reiniciar combo
      setPerfectStreak(0);
      setCombo(0);
      setMultiplier(1);
      
      gameService.recordAttempt('good');
    } else {
      // Fail: oscurecer - inmediato
      requestAnimationFrame(() => {
        setZoneDarken(true);
        setTimeout(() => setZoneDarken(false), FEEDBACK_CONFIG.failDarkenDuration);
      });
      
      // Texto flotante - inmediato
      requestAnimationFrame(() => {
        setFloatingText({ text: 'FAIL!', type: 'fail', active: true });
        setTimeout(() => setFloatingText(null), FEEDBACK_CONFIG.floatingTextDuration);
      });
      
      // Audio - inmediato
      requestAnimationFrame(() => {
        audioSystem.playFail();
      });
      
      // Reiniciar todo
      setPerfectStreak(0);
      setCombo(0);
      setMultiplier(1);
      
      gameService.recordAttempt('fail');
    }

    setLastResult(result);
    setShowResult(true);
    updateState();

    // Continuar automáticamente después de feedback
    setTimeout(() => {
      setShowResult(false);
      setLastResult(null);
      if (gameService.canAttempt() && !isTimeout) {
        generateRoundConfig();
        setCarPosition(0);
        setCarRotation(0);
        setCarScale(1);
        setHasTimedOut(false);
        setTimeRemaining(GAME_CONFIG_BASE.timeLimit);
        startTimeRef.current = Date.now();
        setIsRunning(true);
        isRunningRef.current = true;
        
        // Reiniciar timer
        const startTime = Date.now();
        const updateTimer = () => {
          if (!isRunningRef.current) return;
          
          const elapsed = Date.now() - startTime;
          const remaining = Math.max(0, GAME_CONFIG_BASE.timeLimit - elapsed);
          setTimeRemaining(remaining);

          if (remaining <= 0) {
            setHasTimedOut(true);
            isRunningRef.current = false;
            setIsRunning(false);
            stopGame();
            if (handleResultRef.current) {
              handleResultRef.current('fail', carPosition, true);
            }
          } else {
            timeoutRef.current = setTimeout(updateTimer, 50);
          }
        };
        timeoutRef.current = setTimeout(updateTimer, 50);
        
        // Reiniciar animación
        const animate = () => {
          if (!gameService.canAttempt() || !isRunningRef.current) {
            isRunningRef.current = false;
            setIsRunning(false);
            return;
          }

          const elapsed = Date.now() - startTimeRef.current;
          const cycleDuration = currentCycleDurationRef.current;
          const progress = (elapsed % cycleDuration) / cycleDuration;
          const easedProgress = FEEDBACK_CONFIG.easeInOut(progress);
          const newPosition = easedProgress * 100;
          setCarPosition(Math.min(newPosition, 100));

          const speed = 1 - Math.abs(progress - 0.5) * 2;
          const rotation = speed * 6 * Math.sin(progress * Math.PI * 3);
          setCarRotation(rotation);

          const goodZone = currentGoodZoneRef.current;
          const isInZone = newPosition >= goodZone.start && newPosition <= goodZone.end;
          const scale = isInZone 
            ? 1 + Math.sin(progress * Math.PI * 8) * 0.06
            : 1 + Math.sin(progress * Math.PI * 4) * 0.03;
          setCarScale(scale);

          animationRef.current = requestAnimationFrame(animate);
        };
        animationRef.current = requestAnimationFrame(animate);
      }
    }, 1200);
  }, [gameService, perfectStreak, multiplier, updateState, generateRoundConfig, stopGame, carPosition]);

  // Actualizar ref de handleResult cuando cambie
  useEffect(() => {
    handleResultRef.current = handleResult;
  }, [handleResult]);

  // Manejar tap/click con optimización mobile
  const handleTap = useCallback((e?: React.MouseEvent | React.TouchEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
      // Prevenir scroll en mobile
      if (e.type === 'touchstart') {
        const touchEvent = e as React.TouchEvent;
        touchEvent.preventDefault();
      }
    }
    
    // Bloquear si el cofre está lleno o no se puede intentar
    if (!gameService.canAttempt() || gameState.phase === GamePhase.CHEST_FULL) {
      return;
    }
    
    if (isRunning && !hasTimedOut) {
      stopGame();
      setHasTimedOut(false);
      setTimeRemaining(GAME_CONFIG_BASE.timeLimit);
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      
      const result = calculateResult(carPosition);
      if (handleResultRef.current) {
        handleResultRef.current(result, carPosition);
      }
    }
  }, [isRunning, gameService, hasTimedOut, stopGame, calculateResult, carPosition, gameState.phase]);

  // Manejar abrir cofre
  const handleOpenChest = useCallback(async () => {
    if (gameState.phase !== GamePhase.CHEST_FULL) {
      return;
    }

    setIsOpening(true);
    try {
      await gameService.requestOpenChest();
      updateState();
    } catch (error) {
      console.error('Error al abrir cofre:', error);
      updateState();
    } finally {
      setIsOpening(false);
    }
  }, [gameService, gameState.phase, updateState]);

  // Limpiar al desmontar
  useEffect(() => {
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      if (pulseAnimationRef.current) {
        cancelAnimationFrame(pulseAnimationRef.current);
      }
    };
  }, []);

  // Manejar eliminación de botín
  const handleRemoveLoot = useCallback(() => {
    try {
      gameService.removeLoot();
      updateState();
    } catch (error) {
      console.error('Error al eliminar botín:', error);
    }
  }, [gameService, updateState]);

  // Renderizar CTA del cofre
  const renderChestCTA = () => {
    if (gameState.phase === GamePhase.CHEST_FULL) {
      return (
        <div className="space-y-2">
          <div className="w-full px-6 py-4 bg-gradient-to-r from-yellow-400 to-orange-400 text-white rounded-xl font-bold text-lg text-center shadow-lg">
            💎 Cofre Lleno!
          </div>
          <button
            onClick={handleOpenChest}
            disabled={isOpening}
            className="w-full px-6 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-bold text-lg shadow-lg hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-95"
          >
            {isOpening ? 'Abriendo...' : '🎁 OPEN CHEST (coming soon)'}
          </button>
          {process.env.NODE_ENV === 'development' && (
            <div className="space-y-2">
              <button
                onClick={handleRemoveLoot}
                disabled={gameState.capturedCount === 0}
                className="w-full px-4 py-2 bg-gradient-to-r from-red-500 to-rose-600 text-white rounded-lg font-semibold text-sm shadow-md hover:from-red-600 hover:to-rose-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-95"
              >
                🗑️ Eliminar Botín (-1) [DEV]
              </button>
              <button
                onClick={() => {
                  if (gameService && 'resetChest' in gameService) {
                    (gameService as any).resetChest();
                    updateState();
                    setCombo(0);
                    setPerfectStreak(0);
                    setMultiplier(1);
                    setIsRunning(false);
                    setShowStartModal(true);
                  }
                }}
                className="w-full px-4 py-2 bg-gradient-to-r from-gray-500 to-gray-600 text-white rounded-lg font-semibold text-sm shadow-md hover:from-gray-600 hover:to-gray-700 transition-all active:scale-95"
              >
                🔄 Reset Chest [DEV]
              </button>
            </div>
          )}
        </div>
      );
    }

    if (gameState.phase === GamePhase.OPENING_REQUESTED) {
      return (
        <div className="w-full px-6 py-4 bg-gradient-to-r from-yellow-400 to-orange-400 text-white rounded-xl font-bold text-lg text-center shadow-lg">
          ✨ Cofre abierto (mock) - Reveal próximamente
        </div>
      );
    }

    if (gameState.capturedCount > 0 && process.env.NODE_ENV === 'development') {
      return (
        <div className="space-y-2">
          <button
            onClick={handleRemoveLoot}
            disabled={gameState.capturedCount === 0}
            className="w-full px-4 py-2 bg-gradient-to-r from-red-500 to-rose-600 text-white rounded-lg font-semibold text-sm shadow-md hover:from-red-600 hover:to-rose-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-95"
          >
            🗑️ Eliminar Botín (-1) [DEV]
          </button>
          <button
            onClick={() => {
              if (gameService && 'resetChest' in gameService) {
                (gameService as any).resetChest();
                updateState();
                setCombo(0);
                setPerfectStreak(0);
                setMultiplier(1);
                setIsRunning(false);
                setShowStartModal(true);
              }
            }}
            className="w-full px-4 py-2 bg-gradient-to-r from-gray-500 to-gray-600 text-white rounded-lg font-semibold text-sm shadow-md hover:from-gray-600 hover:to-gray-700 transition-all active:scale-95"
          >
            🔄 Reset Chest [DEV]
          </button>
        </div>
      );
    }

    return null;
  };

  // Renderizar estado del cofre
  const renderChestStatus = () => {
    const percentage = (gameState.capturedCount / gameState.chestCapacity) * 100;
    
    return (
      <div className="mb-4">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-semibold text-gray-700">
            💎 Cofre: {gameState.capturedCount} / {gameState.chestCapacity}
          </span>
          <div className="flex items-center gap-2">
            {multiplier === 2 && (
              <span className="text-xs font-black text-yellow-500 bg-yellow-100 px-2 py-1 rounded-full animate-pulse shadow-lg">
                ⚡ x2
              </span>
            )}
            {combo > 0 && (
              <span className="text-xs font-bold text-orange-500 animate-pulse">
                🔥 x{combo}
              </span>
            )}
            {perfectStreak > 0 && perfectStreak < 5 && (
              <span className="text-xs font-semibold text-green-600">
                ✨ {perfectStreak}/5
              </span>
            )}
          </div>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-3 shadow-inner">
          <div
            className="bg-gradient-to-r from-blue-500 to-purple-500 h-3 rounded-full transition-all duration-300 shadow-md"
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>
    );
  };

  // Renderizar selector de dificultad
  const renderDifficultySelector = () => {
    if (isRunning || gameState.phase === GamePhase.CHEST_FULL) return null;

    return (
      <div className="mb-3">
        <div className="text-xs text-gray-600 mb-1 text-center">Dificultad:</div>
        <div className="flex gap-2">
          {(['easy', 'normal', 'hard'] as DifficultyPreset[]).map((preset) => {
            const config = DIFFICULTY_PRESETS[preset];
            const isActive = difficulty === preset;
            return (
              <button
                key={preset}
                onClick={() => setDifficulty(preset)}
                className={`flex-1 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg scale-105'
                    : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                }`}
              >
                {config.name}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  // Renderizar minijuego
  const renderMinigame = () => {
    const perfectZoneTop = currentPerfectZone.start;
    const perfectZoneHeight = currentPerfectZone.end - currentPerfectZone.start;
    const goodZoneTop = currentGoodZone.start;
    const goodZoneHeight = currentGoodZone.end - currentGoodZone.start;

    // Calcular shake del auto
    const shakeX = carShake ? (Math.random() - 0.5) * FEEDBACK_CONFIG.carShakeIntensity * 2 : 0;
    const shakeY = carShake ? (Math.random() - 0.5) * FEEDBACK_CONFIG.carShakeIntensity * 2 : 0;

    // Verificar si el juego está bloqueado
    const isGameLocked = gameState.phase === GamePhase.CHEST_FULL || !gameService.canAttempt();

    return (
      <div className="mb-4">
        <div
          ref={gameAreaRef}
          onClick={handleTap}
          onTouchStart={handleTap}
          onTouchMove={(e) => {
            // Prevenir scroll mientras se juega
            if (isRunning && !isGameLocked) {
              e.preventDefault();
            }
          }}
          className={`relative w-full bg-gradient-to-b from-gray-800 via-gray-700 to-gray-800 rounded-xl overflow-hidden border-4 border-gray-600 shadow-2xl transition-all duration-200 ${
            isGameLocked 
              ? 'cursor-not-allowed opacity-60 grayscale' 
              : zoneDarken 
                ? 'brightness-75 cursor-pointer' 
                : 'cursor-pointer'
          }`}
          style={{ 
            touchAction: isGameLocked ? 'auto' : 'none',
            WebkitTouchCallout: 'none',
            WebkitUserSelect: 'none',
            userSelect: 'none',
            height: GAME_CONFIG_BASE.gameAreaHeight,
            minHeight: '400px',
            maxHeight: '600px',
            pointerEvents: isGameLocked ? 'none' : 'auto',
          }}
        >
          {/* Líneas de referencia */}
          <div className="absolute inset-0 opacity-20">
            {[0, 25, 50, 75, 100].map((pos) => (
              <div
                key={pos}
                className="absolute w-full border-t border-white"
                style={{ top: `${pos}%` }}
              />
            ))}
          </div>

          {/* Zona buena (azul) */}
          <div
            className={`absolute left-0 right-0 bg-blue-500 border-y-4 border-blue-400 shadow-inner transition-opacity duration-150 ${
              zoneFlash.type === 'good' ? 'opacity-80 brightness-150' : 'opacity-40'
            }`}
            style={{
              top: `${goodZoneTop}%`,
              height: `${goodZoneHeight}%`,
            }}
          >
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-xs font-black text-white drop-shadow-lg bg-blue-600 px-2 py-1 rounded-full">
                ✅ SEGURA
              </span>
            </div>
          </div>

          {/* Zona perfecta (verde) con pulse */}
          <div
            className={`absolute left-0 right-0 bg-gradient-to-b from-green-400 to-emerald-500 border-y-4 border-green-300 shadow-2xl transition-all duration-150 ${
              zoneFlash.type === 'perfect' ? 'opacity-100 brightness-150 scale-105' : 'opacity-70'
            }`}
            style={{
              top: `${perfectZoneTop}%`,
              height: `${perfectZoneHeight}%`,
              transform: `scaleY(${perfectZonePulse})`,
              transformOrigin: 'center',
              boxShadow: `0 0 ${perfectZonePulse * 20}px rgba(34, 197, 94, ${FEEDBACK_CONFIG.perfectZoneGlowIntensity * perfectZonePulse})`,
            }}
          >
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-xs font-black text-white drop-shadow-lg bg-green-600 px-2 py-1 rounded-full">
                ⭐ PERFECT
              </span>
            </div>
            {/* Efecto brillante animado */}
            <div 
              className="absolute inset-0 bg-gradient-to-b from-transparent via-white to-transparent opacity-20"
              style={{
                animation: 'pulse 1.2s ease-in-out infinite',
              }}
            />
          </div>

          {/* Auto con shake */}
          <div
            className="absolute left-1/2 z-10"
            style={{
              top: `${carPosition}%`,
              transform: `translate(calc(-50% + ${shakeX}px), calc(-50% + ${shakeY}px)) rotate(${carRotation}deg) scale(${carScale})`,
              transition: carShake ? 'none' : 'transform 0.075s linear',
            }}
          >
            {isRunning && carPosition > 10 && (
              <div 
                className="absolute inset-0 blur-sm opacity-30"
                style={{ transform: 'translate(0, 10px)' }}
              >
                <div className="text-5xl">🚗</div>
              </div>
            )}
            <div className="text-6xl drop-shadow-2xl filter brightness-110 relative z-10">
              🚗
            </div>
          </div>

          {/* Texto flotante */}
          {floatingText && floatingText.active && (
            <div
              className="absolute left-1/2 z-30 pointer-events-none"
              style={{
                top: `${carPosition}%`,
                transform: 'translate(-50%, -100%)',
                animation: 'floatUp 0.5s ease-out forwards',
              }}
            >
              <div
                className={`text-3xl font-black px-4 py-2 rounded-lg shadow-2xl ${
                  floatingText.type === 'perfect'
                    ? 'bg-gradient-to-r from-green-500 to-emerald-500 text-white'
                    : floatingText.type === 'good'
                    ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white'
                    : 'bg-gradient-to-r from-red-500 to-rose-500 text-white'
                }`}
              >
                {floatingText.text}
              </div>
            </div>
          )}

          {/* Resultado overlay */}
          {showResult && lastResult && (
            <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-70 rounded-xl z-20">
              <div
                className={`text-4xl font-black px-8 py-4 rounded-2xl shadow-2xl transform animate-bounce ${
                  lastResult === 'perfect'
                    ? 'bg-gradient-to-r from-green-500 to-emerald-500 text-white'
                    : lastResult === 'good'
                    ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white'
                    : 'bg-gradient-to-r from-red-500 to-rose-500 text-white'
                }`}
              >
                {lastResult === 'perfect'
                  ? `✨ PERFECT! +${multiplier === 2 ? '2 (x2)' : '1'}`
                  : lastResult === 'good'
                  ? '👍 GOOD! +1'
                  : '❌ FAIL! 0'}
              </div>
            </div>
          )}

          {/* Overlay de bloqueo cuando el cofre está lleno */}
          {isGameLocked && (
            <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50 rounded-xl z-30">
              <div className="text-center px-4">
                <div className="text-6xl mb-2">🔒</div>
                <div className="text-xl font-black text-white mb-2">Cofre Lleno</div>
                <div className="text-sm text-gray-300">Toca "OPEN CHEST" para continuar</div>
              </div>
            </div>
          )}
        </div>

        {/* Instrucciones */}
        <div className="text-xs text-gray-700 mb-2 text-center px-2 space-y-1">
          <div className="font-bold text-gray-800">
            👆 Toca cuando el auto esté en las zonas
          </div>
          <div className="flex justify-center items-center gap-3 text-xs">
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></span>
              Perfect
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 bg-blue-500 rounded-full"></span>
              Good
            </span>
          </div>
        </div>

        {/* Modal de inicio */}
        {showStartModal && !isRunning && gameService.canAttempt() && (
          <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-80 rounded-xl z-30">
            <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-6 shadow-2xl border-4 border-gray-600 max-w-xs w-full mx-4">
              <div className="text-center space-y-4">
                <div className="text-6xl mb-2">🚗</div>
                <h3 className="text-2xl font-black text-white mb-2">Auto Heist</h3>
                <p className="text-sm text-gray-300 mb-4">
                  Toca cuando el auto esté en las zonas seguras
                </p>
                <button
                  onClick={() => {
                    setShowStartModal(false);
                    startGame();
                  }}
                  onTouchStart={(e) => {
                    e.preventDefault();
                    setShowStartModal(false);
                    startGame();
                  }}
                  className="w-full px-6 py-4 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-xl font-black text-lg shadow-lg hover:from-green-700 hover:to-emerald-700 active:scale-95 transition-all"
                >
                  🎮 Iniciar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Indicador cuando está corriendo */}
        {isRunning && !hasTimedOut && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 bg-red-600 text-white px-4 py-2 rounded-full font-black text-sm animate-pulse shadow-lg">
            👆 ¡TOCA!
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="w-full max-w-md mx-auto p-3 sm:p-4 bg-white rounded-2xl shadow-xl">
      <div className="text-center mb-3">
        <h2 className="text-xl sm:text-2xl font-black bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-1">
          🚗 Auto Heist
        </h2>
      </div>

      {/* Barra de tiempo */}
      {isRunning && !hasTimedOut && (
        <div className="mb-3 space-y-1">
          <div className="flex justify-between items-center text-xs text-gray-600">
            <span>Tiempo restante</span>
            <span className={`font-semibold ${
              timeRemaining < 1500 ? 'text-red-500 animate-pulse' :
              timeRemaining < 2500 ? 'text-orange-500' :
              'text-gray-600'
            }`}>
              {(timeRemaining / 1000).toFixed(1)}s
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-100 ${
                timeRemaining < 1500 ? 'bg-gradient-to-r from-red-500 to-red-600' :
                timeRemaining < 2500 ? 'bg-gradient-to-r from-orange-500 to-orange-600' :
                'bg-gradient-to-r from-blue-500 to-blue-600'
              }`}
              style={{ width: `${(timeRemaining / GAME_CONFIG_BASE.timeLimit) * 100}%` }}
            />
          </div>
        </div>
      )}

      {renderChestStatus()}

      {/* Selector de dificultad */}
      {renderDifficultySelector()}

      {/* Minijuego */}
      {renderMinigame()}

      {/* CTA del cofre */}
      <div className="mt-4">
        {renderChestCTA()}
      </div>

      {/* Error */}
      {gameState.phase === GamePhase.ERROR && gameState.errorMessage && (
        <div className="mt-4 p-3 bg-red-100 text-red-800 rounded-lg text-sm text-center">
          ⚠️ Error: {gameState.errorMessage}
        </div>
      )}

      {/* Estilos CSS para animaciones */}
      <style jsx>{`
        @keyframes floatUp {
          0% {
            opacity: 1;
            transform: translate(-50%, -100%) translateY(0);
          }
          100% {
            opacity: 0;
            transform: translate(-50%, -100%) translateY(-${FEEDBACK_CONFIG.floatingTextSlideDistance}px);
          }
        }
      `}</style>
    </div>
  );
}
