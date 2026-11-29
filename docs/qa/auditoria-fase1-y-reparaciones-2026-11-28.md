# Auditoría QA — Aventura Vida Biblia
Fecha: 2026-11-28
Rama: `qa/auditoria-integral-juegos`
Alcance de esta entrega: Fase 1 (diagnóstico compartido) y correcciones puntuales de ciclo de vida/controles; se añade restauración segura de la misión completada del mundo 3D. No se modificó producción.

## Hallazgos y correcciones

| Archivo | Severidad | Causa raíz / hallazgo | Corrección aplicada | Prueba y resultado |
|---|---|---|---|---|
| `components/games/game-player.tsx` | Alto | El lanzador seleccionaba un nodo React desde un objeto sin una ruta visible para claves ausentes/desconocidas; la cobertura de módulos podía desincronizarse del tipo de juego. | Registro exhaustivo `Record<BiblicalGameKey, ...>` verificado por TypeScript y pantalla explícita de módulo no disponible. La creación del módulo Quiz recibe el slug real del juego. | Verificación estática en `verify-game-modules.ts`: PASS para 17 módulos/registro. El build Next.js compiló este archivo en el deployment de QA; el typecheck global sigue pendiente del resultado final del build. |
| `components/games/game-shell.tsx` | Medio | El Error Boundary no registraba el error y podía conservar estado de fallo al navegar entre fichas de juego. | Se registra error y component stack en consola; el límite se remonta por `game.slug`. | Revisión estática del código; prueba real de navegación y fallo inducido en navegador pendiente. |
| `components/games/puzzle-game.tsx` | Medio | El temporizador seguía activo mientras la pestaña estaba oculta, causando avance no visible y desajuste al volver. | El temporizador solo se ejecuta mientras la página está visible; el contador conserva el valor al volver. | Assertion de regresión en `verify-game-modules.ts`: PASS; prueba real de suspensión/reanudación en móvil pendiente. |
| `components/games/vowels-game.tsx` | Medio | La síntesis de voz podía continuar después de desmontar la actividad. | Cancelación de SpeechSynthesis en el cleanup de desmontaje. | Assertion de regresión: PASS; verificación de audio en dispositivos físicos pendiente. |
| `components/games/baby-abc-game.tsx` | Medio | El audio de la actividad ABC podía quedar reproduciéndose al cambiar de modo o salir. | Cancelación de SpeechSynthesis al desmontar AlphabetTrail. | Assertion de regresión: PASS; verificación de audio en dispositivos físicos pendiente. |
| `components/games/bible-maze-game.tsx` | Medio | Un pointer cancelado podía dejar el estado de deduplicación del gesto desincronizado; los controles no declaraban explícitamente que son táctiles. | Se restablece el estado ante `pointercancel` y `lostpointercapture`; controles con `touch-none select-none`. | Assertions de regresión: PASS; pruebas multitáctiles y de rotación en móvil pendientes. |
| `components/creation-world.tsx` | Medio | Escena 3D sensible a pausas largas y pérdida de foco; el movimiento podía acumular un delta grande. | Se conserva el límite de delta de 50 ms y liberación de entradas en blur/visibilitychange; controles visibles en tablet. | Verificación estática existente: PASS. No hay medición real de FPS, memoria ni prueba prolongada todavía. |
| `components/creation-world.tsx` | Medio | Al restaurar cuatro luces guardadas, `completedRef` se marcaba como completado pero el hook de victoria no se restauraba; el usuario veía una escena sin luces y sin cierre claro. | Se muestra una pantalla de misión ya completada y se evita llamar de nuevo a `finish`, para no duplicar recompensas al restaurar. | Assertion añadida a `verify-game-modules.ts`; resultado pendiente del siguiente prebuild. |
| `lib/offline/sync-client.ts`, `components/games/game-shell.tsx`, `components/player-progress-provider.tsx` | Alto | La cola IndexedDB solo persiste `GAME_PROGRESS`; los finales de partida dependen de la sesión y resultado en memoria del hook. Una recarga offline puede perder una finalización pendiente y el inicio offline no tiene sesión autenticada que el servidor pueda validar. | No se cambió el protocolo de recompensas en esta entrega: ampliar la cola sin una validación de sesión idempotente del servidor permitiría reclamar recompensas no verificadas. | Hallazgo confirmado por inspección de flujo y contratos; requiere diseño e integración servidor/cliente antes de corregirse. |
| `components/games/game-player.tsx`, `app/juegos/[slug]/jugar/page.tsx`, `lib/content.ts`, `prisma/seed.ts` | Alto | La ruta depende de la coincidencia entre slug, gameKey, adaptador y módulo sembrado en Prisma. | Se añadió verificación de cobertura de catálogo y registro en el script de módulos. | Build: el prebuild reportó 17 juegos y 35 rutas offline únicas; no sustituye una prueba E2E de abrir cada juego. |

## Pruebas ejecutadas

- Vercel prebuild del commit `f6c3618938c51db0fb14d09943f3678974165f38`:
  - Prisma Client generation: PASS.
  - `verify-offline-pack.ts`: PASS — 17 juegos y 35 rutas offline únicas.
  - `verify-creation-world.ts`: PASS — verificaciones estáticas del avatar/controles/misión 3D.
  - `verify-game-modules.ts`: PASS — 17 adaptadores/registro y assertions de launcher, temporizador, audio y gestos táctiles.
- Next.js production compile: PASS — `Compiled successfully`.
- Type checking / lint: deployment seguía en BUILDING al redactar esta evidencia; resultado final no confirmado.
- No se ejecutaron pruebas E2E de navegador, pruebas físicas Android/iOS, pérdida real de red, reinicio de sesión, pruebas largas ni profiling de memoria/FPS. Ningún juego queda certificado como funcional solo con estas pruebas.

## Pendiente antes de fusionar

1. Esperar el resultado final de Vercel: lint, TypeScript, generación de páginas y deployment READY.
2. Ejecutar E2E real de los 17 juegos en escritorio y móvil; cubrir inicio, victoria, derrota, reinicio y cambio de juego.
3. Probar modo avión, desconexión durante partida, recarga, cierre/reapertura y reconexión; diseñar cola durable de finalizaciones con sesión firmada/idempotencia en servidor.
4. Verificar orientación, safe areas, multitouch y escalado en Android/iOS reales. Solo Little Big Heroes y Creation World se identifican como escenarios panorámicos en el estado actual.
5. Perfilar sesiones 3D prolongadas y comprobar liberación de geometrías, materiales, texturas, listeners y render loop.
6. Revisar autenticación/recompensas, configuración de PvP y secretos/cron en Vercel, y políticas RLS antes de activar esos sistemas.
8. Validar que una misión 3D completada persiste tras recarga y que el botón de nueva exploración reinicia luces, controles y estado de victoria sin duplicar recompensas.
7. No fusionar ni desplegar a producción hasta que las pruebas anteriores tengan evidencia y revisión explícita.

## Estado de aprobación

**QA parcial; no aprobado para producción.** Los cambios de esta entrega están en la rama QA. Los resultados estáticos/prebuild indicados son PASS; las pruebas reales de navegador/móvil/offline siguen pendientes.
