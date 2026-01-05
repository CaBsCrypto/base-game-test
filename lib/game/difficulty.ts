/**
 * Configuración de dificultad del minijuego
 * 
 * Define presets de dificultad con parámetros balanceados
 * para diferentes niveles de habilidad.
 */

export type DifficultyPreset = 'easy' | 'normal' | 'hard';

export interface DifficultyConfig {
  /** Nombre del preset */
  name: string;
  /** Ancho de la zona perfecta como porcentaje del área total */
  perfectZoneWidthPercent: number;
  /** Multiplicador de velocidad (1.0 = base, <1.0 = más lento, >1.0 = más rápido) */
  speedMultiplier: number;
  /** Ancho de la zona buena como porcentaje */
  goodZoneWidthPercent: number;
  /** Descripción del preset */
  description: string;
}

/**
 * Configuraciones de dificultad
 * 
 * Balance objetivo: ~60-70% de aciertos en NORMAL
 */
export const DIFFICULTY_PRESETS: Record<DifficultyPreset, DifficultyConfig> = {
  easy: {
    name: 'Fácil',
    perfectZoneWidthPercent: 30, // Zona muy amplia
    speedMultiplier: 0.8, // 20% más lento
    goodZoneWidthPercent: 50, // Zona buena muy amplia
    description: 'Zonas amplias, velocidad reducida',
  },
  normal: {
    name: 'Normal',
    perfectZoneWidthPercent: 22, // Zona moderada
    speedMultiplier: 1.0, // Velocidad base
    goodZoneWidthPercent: 35, // Zona buena moderada
    description: 'Balance perfecto',
  },
  hard: {
    name: 'Difícil',
    perfectZoneWidthPercent: 15, // Zona pequeña
    speedMultiplier: 1.3, // 30% más rápido
    goodZoneWidthPercent: 25, // Zona buena pequeña
    description: 'Zonas pequeñas, alta velocidad',
  },
};

/**
 * Obtiene la configuración de dificultad
 */
export function getDifficultyConfig(preset: DifficultyPreset): DifficultyConfig {
  return DIFFICULTY_PRESETS[preset];
}


