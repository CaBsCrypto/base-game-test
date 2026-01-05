/**
 * Configuración de feedback visual y sonoro
 * 
 * Define duraciones, intensidades y efectos para el feedback
 * del minijuego. Todos los valores están en milisegundos.
 */

export const FEEDBACK_CONFIG = {
  // Flash de zona
  zoneFlashDuration: 120, // Duración del flash (ms)
  
  // Shake del auto
  carShakeIntensity: 3, // Píxeles de movimiento
  carShakeDuration: 120, // Duración del shake (ms)
  
  // Texto flotante
  floatingTextDuration: 500, // Duración total de la animación
  floatingTextFadeStart: 300, // Cuando empieza a desvanecerse
  floatingTextSlideDistance: 40, // Píxeles que sube
  
  // Oscurecimiento en fail
  failDarkenDuration: 200, // Duración del oscurecimiento
  
  // Pulse de zona perfecta
  perfectZonePulseDuration: 1200, // Duración del ciclo de pulse (ms)
  perfectZonePulseScaleMin: 0.96, // Escala mínima
  perfectZonePulseScaleMax: 1.0, // Escala máxima
  perfectZoneGlowIntensity: 0.3, // Intensidad del glow (0-1)
  
  // Easing functions (para movimiento suave)
  easeInOut: (t: number): number => {
    return t < 0.5
      ? 2 * t * t
      : 1 - Math.pow(-2 * t + 2, 2) / 2;
  },
} as const;


