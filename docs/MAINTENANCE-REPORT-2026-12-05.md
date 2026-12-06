# Informe de mantenimiento — 2026-12-05

## Alcance y seguridad

- Repositorio: `edwjacpinros2012-dev/aventura-vida-biblia`.
- Rama auditada: `qa/auditoria-integral-juegos`.
- Commit auditado: `7de7e49708413ac64a6097e6913d30149c9abe63`.
- Esta rama de mantenimiento se creó desde ese commit para registrar la auditoría sin alterar `main`, producción ni la rama QA.
- No se ejecutaron migraciones ni escrituras en bases de datos.

## Estado comprobado

| Área | Resultado | Evidencia |
| --- | --- | --- |
| GitHub Actions | PASS | Ejecución `46316591827`, Quality checks #24, conclusión `success` (29 nov 2026). |
| Vercel Preview | READY | Deployment `dpl_7LUdBijWe5xjskGFa8QZLWZ7UyCg`, commit coincidente con la rama QA. |
| Vercel URL | Disponible | https://aventura-vida-biblia-1dhwzd8cd-edwpin.vercel.app |
| Catálogo | 17 juegos | La verificación automatizada `verify-game-modules` forma parte de `prebuild`. |
| Offline | Verificación automatizada | `verify-offline-pack.ts` se ejecuta en `prebuild`. |
| Mundo 3D | Verificación automatizada | `verify-creation-world.ts` se ejecuta en `prebuild`. |
| Pull request #10 | Abierto, draft | La rama origen es `maintenance/juegos-16-tetris-endless-current`; su base es `feature/google-family-oauth`, no la rama QA auditada. |

## Hallazgos y trabajo pendiente

1. Hay despliegues históricos de la rama QA en estados `CANCELED` y al menos uno `ERROR`; el deployment más reciente del commit auditado está `READY`. No confundir cancelaciones de builds sustituidos con un fallo del deployment actual.
2. La descripción del PR #10 documenta 17 juegos, 35 rutas offline y controles del mundo 3D. Las pruebas automatizadas no sustituyen una sesión manual de cada juego en móviles y escritorio.
3. El archivo `PLAN.md` aún describe una fase inicial y ocho minijuegos, por lo que su documentación está desactualizada respecto del código actual.
4. La única instancia Supabase visible para la conexión tiene el nombre `Titanes-del-Pac-fico-`. No hay evidencia suficiente para vincularla con Aventura Vida Biblia; por seguridad no se consultó su contenido ni se modificó.
5. La autenticación Google/familiar, la persistencia real de progreso, las salas multijugador y los flujos administrativos deben probarse de extremo a extremo antes de considerarlos listos para producción.

## Próximas acciones recomendadas

- Actualizar `PLAN.md` para reflejar las funciones existentes y separar claramente implementado, parcial y pendiente.
- Ejecutar pruebas manuales en móvil y escritorio: abrir cada juego, iniciar, pausar/reiniciar cuando aplique, completar, validar recompensas y volver a cargar.
- Verificar que el proyecto Supabase correcto esté enlazado antes de ejecutar cualquier consulta o migración.
- Mantener el PR #10 como draft hasta comprobar la base de integración, sus checks y el build optimizado final.
- No fusionar a `main` ni promover a producción sin revisión del diff, checks verdes y validación manual.

## Criterio de aceptación

Un juego solo se considera listo cuando aparece en el catálogo, tiene ruta válida y adaptador registrado, abre sin errores, soporta sus controles previstos, finaliza correctamente y no duplica recompensas. Para offline, además, debe poder abrirse con recursos previamente almacenados y sincronizar progreso sin sobrescribir datos recientes.
