import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync("components/creation-world.tsx", "utf8");
assert.match(source, /capsuleGeometry/, "El personaje debe usar geometría 3D, no una imagen plana.");
assert.match(source, /leftArm|rightArm/, "El avatar debe incluir extremidades animables.");
assert.match(source, /jump\.current\.velocity/, "El movimiento debe implementar física de salto.");
assert.match(source, /onPointerDown/, "El mundo debe ofrecer controles táctiles.");
assert.match(source, /lights\.map/, "La misión debe conservar sus cuatro objetos coleccionables.");
assert.match(source, /collidesWithWorld/, "El avatar debe respetar las colisiones con árboles, casas y guardián.");
assert.match(source, /queueMicrotask/, "Las recogidas y cambios de proximidad deben salir del bucle de render.");
assert.match(source, /useGameCompletion\("creation-world"\)/, "La misión 3D debe iniciar el flujo de progreso autenticado.");
assert.match(source, /finish\(\{points:400,xp:120\}\)/, "La misión 3D debe conceder su recompensa al reunir las cuatro luces.");
assert.match(source, /completedRef\.current/, "La misión 3D debe evitar recompensas duplicadas al recargar.");
assert.doesNotMatch(source, /TextureLoader|planeGeometry args=\{\[1\.8,2\.9\]\}/, "El avatar no debe volver a ser un sprite plano.");
console.log("PASS: avatar 3D procedural, animación de extremidades, salto, controles táctiles y misión de cuatro luces.");
