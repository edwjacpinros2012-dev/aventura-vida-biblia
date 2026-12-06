# Plan de desarrollo — Aventura Vida Biblia

## Estado del producto

La aplicación ya supera la fase de maqueta inicial. El repositorio contiene una plataforma Next.js con catálogo de 17 juegos, módulos internos, rutas de contenido y progreso, recursos offline, mundo 3D y esquema Prisma/PostgreSQL. Esto describe código presente, no garantiza que cada flujo esté validado en producción.

## Implementado en el repositorio (requiere regresión continua)

1. Next.js App Router, TypeScript y Tailwind CSS.
2. Inicio, catálogo, fichas de juego y navegación responsive.
3. Catálogo de 17 juegos jugables con claves internas y adaptadores.
4. Shell compartido para estados de juego, resultados y progreso.
5. Juegos bíblicos y educativos, incluidos sopa de letras, memoria, laberinto, mundo de creación 3D y Bloques sin fin.
6. Recursos SVG propios para portadas.
7. Prisma y migraciones PostgreSQL para perfiles, juegos, sesiones y progreso.
8. Rutas API de contenido, offline y sesiones de juego.
9. Paquete offline, Service Worker y utilidades de almacenamiento/sincronización.
10. Verificaciones automatizadas para catálogo/módulos, paquete offline y mundo 3D.

## Parcial o pendiente de validar de extremo a extremo

- Autenticación Google y asociación segura de cuentas familiares.
- Roles, permisos y protección de rutas administrativas.
- Persistencia del progreso, XP, puntos y recompensas con validación del servidor en todos los juegos.
- Salas multijugador, presencia, reconexión y sincronización.
- IA de misiones/contenido: límites, moderación, trazabilidad y aprobación de cambios.
- Descarga offline en dispositivos reales, actualización de paquetes y sincronización tras reconectar.
- Accesibilidad, rendimiento y controles táctiles en dispositivos de gama baja.
- Pruebas manuales de cada uno de los 17 juegos en escritorio y móvil.

## Próximas fases

### Fase A — Estabilización y calidad
- Mantener lint, typecheck, verificaciones de juego/offline y build en CI.
- Agregar pruebas unitarias de reglas y pruebas de integración para APIs y recompensas.
- Ejecutar una matriz manual de los 17 juegos: abrir, jugar, pausar/reiniciar, completar, recargar y comprobar que no haya recompensas duplicadas.
- Verificar navegación profunda y rutas inexistentes para evitar pantallas 404 inesperadas.

### Fase B — Cuentas familiares
- Confirmar el proyecto Supabase/PostgreSQL correcto antes de cualquier migración.
- Completar Google OAuth sin romper cuentas existentes.
- Asociar perfiles infantiles a una cuenta familiar con autorización y controles parentales.
- Proteger sesiones, callbacks, cookies, CSRF, límites de intentos y operaciones sensibles.
- Validar migraciones en entorno de prueba antes de producción.

### Fase C — Progreso y economía de juego
- Hacer que el servidor sea la autoridad de sesiones, XP, puntos, inventario y recompensas.
- Aplicar idempotencia para evitar premios duplicados por doble clic, reintentos o desconexiones.
- Añadir pruebas de integridad, límites y auditoría para cada operación.

### Fase D — Multijugador y mundo 3D
- Validar salas, invitaciones, permisos, reconexión y estado compartido.
- Medir FPS, memoria, carga de recursos y controles táctiles en móviles reales.
- Mantener alternativas 2D/ligeras cuando WebGL no esté disponible.

### Fase E — IA y contenido administrado
- Separar sugerencias de IA de publicaciones automáticas.
- Exigir validación de esquema, moderación, límites de uso y aprobación humana para contenido visible a menores.
- Registrar quién aprobó cada cambio y permitir reversión.

## Reglas de despliegue y datos

- No desplegar directamente a producción desde ramas de mantenimiento.
- No fusionar un PR sin checks verdes, revisión del diff y validación funcional.
- Mantener secretos solo en variables protegidas del proveedor; nunca en el repositorio.
- No ejecutar migraciones ni escrituras hasta identificar inequívocamente la base de datos del proyecto.
- Mantener backups y un plan de reversión antes de cambios de esquema.
- Un deployment `READY` confirma que el proveedor completó el despliegue; no sustituye pruebas funcionales de usuario.

## Criterios de aceptación por juego

Un juego está listo cuando tiene ficha y ruta válidas, clave y adaptador registrados, controles accesibles, estado de carga/error/victoria correcto, reglas probadas, guardado coherente y recompensas idempotentes. Para offline, debe abrir con recursos previamente almacenados y sincronizar cambios sin sobrescribir progreso más reciente.
