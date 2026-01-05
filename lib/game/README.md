# Game Service Architecture

Arquitectura de servicio para el minijuego Auto Heist, preparada para integración Web3 futura.

## Estructura

```
lib/game/
├── types.ts              # Tipos del dominio (GamePhase, GameState, etc.)
├── IGameService.ts       # Interfaz del servicio
├── LocalGameService.ts   # Implementación local (V1 - funcional)
├── Web3GameService.ts    # Stub para Web3 (no funcional todavía)
├── gameEvents.ts         # Sistema de eventos internos
└── index.ts              # Exportaciones
```

## Uso Básico

### Con LocalGameService (desarrollo local)

```tsx
import { LocalGameService } from '@/lib/game';
import AutoHeistGame from '@/components/minigame/AutoHeistGame';

// Crear instancia del servicio
const gameService = new LocalGameService({
  chestCapacity: 10,
  isDev: true, // Permite resetChest()
});

// Usar en el componente
<AutoHeistGame gameService={gameService} />
```

### Con Web3GameService (futuro)

```tsx
import { Web3GameService } from '@/lib/game';

// Cuando esté implementado:
const gameService = new Web3GameService({
  chestCapacity: 10,
  // Configuración Web3 (wallet, contract, etc.)
});

<AutoHeistGame gameService={gameService} />
```

## Máquina de Estados

```
IDLE → PLAYING → CHEST_FULL → OPENING_REQUESTED → (futuro: WAITING_ONCHAIN → REVEAL_READY)
```

- **IDLE**: Estado inicial
- **PLAYING**: Jugando activamente
- **CHEST_FULL**: Cofre lleno (10/10), listo para abrir
- **OPENING_REQUESTED**: Se solicitó abrir (local mock o Web3 iniciado)
- **WAITING_ONCHAIN**: (Web3) Esperando confirmación on-chain
- **REVEAL_READY**: (Web3) Reveal listo para mostrar
- **ERROR**: Error en alguna operación

## API del Servicio

### `getState(): GameState`
Obtiene el estado actual del juego.

### `recordAttempt(result: 'perfect' | 'good' | 'fail'): void`
Registra un intento:
- `perfect` o `good`: suma +1 al cofre
- `fail`: no suma nada

### `canAttempt(): boolean`
Verifica si se puede realizar un intento (no bloqueado, fase correcta).

### `requestOpenChest(): Promise<void>`
Solicita abrir el cofre. En LocalGameService solo cambia la fase (mock).

### `resetChest(): void`
Resetea el cofre (solo en modo desarrollo).

## Eventos

El servicio emite eventos internos (por ahora solo console.log):

- `MINIGAME_ATTEMPT`: Se realizó un intento
- `MINIGAME_SUCCESS`: El intento fue exitoso
- `CHEST_FULL`: El cofre se llenó
- `CHEST_OPEN_REQUESTED`: Se solicitó abrir el cofre
- `GAME_ERROR`: Error en alguna operación

## Próximos Pasos (Web3)

Cuando se integre Web3, `Web3GameService.requestOpenChest()` deberá:

1. Verificar wallet conectado
2. Approve/permit token si es necesario
3. Llamar a `openChest()` en el contrato
4. Esperar VRF (Chainlink)
5. Obtener resultado del reveal
6. Resetear cofre

Todos estos pasos están documentados como TODOs en `Web3GameService.ts`.


