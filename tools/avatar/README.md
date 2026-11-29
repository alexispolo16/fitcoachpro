# Pipeline del avatar 3D

Construye `public/models/avatar-hombre.glb` y `avatar-mujer.glb` a partir de los recursos **CC0** de
[MakeHuman](https://github.com/makehumancommunity/makehuman) (`LICENSE.ASSETS.md`: dominio público, uso comercial permitido).

```bash
pip install pillow          # solo para las texturas
npm run avatar:todo         # descarga → texturas → GLB   (Node ≥ 22.18 por el import de TypeScript)
```

| Paso | Script             | Qué hace                                                                                                                                                                                                                                                                    |
| ---- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | `descargar.sh`     | Baja la malla base `hm08`, los _targets_ (sexo, peso, musculatura, medidas, grasa por segmento), los ojos y el esqueleto a `cache/` (≈ 9 MB, ignorado por git).                                                                                                             |
| 2    | `texturas.py`      | Genera con PIL el albedo de piel, el relieve de poros y reduce el ojo. Todo procedural.                                                                                                                                                                                     |
| 3    | `build-avatar.mjs` | Aplica el estado macro (adulto joven, musculatura y peso medios), calcula los **planos de medición** de las 14 regiones a partir de las articulaciones, recorta la ropa interior, exporta los 32 _morph targets_ como accesores dispersos y escribe el GLB (`lib-glb.mjs`). |

## Contrato del GLB (para sustituirlo por otro modelo)

La app solo exige esto; cualquier GLB que lo cumpla funciona (`src/modules/avatar/engine/cargar.ts`):

- Metros, eje Y arriba, pies en `y = 0`, mira a `+Z`; la **izquierda** de la persona está en `+X`.
- Nodo raíz `Avatar` con `extras`: `{ sexo, alturaM, regiones: [{ id, centro, normal, radio, perimetroBaseCm, morph, eje, p1?, p2? }] }`.
- Malla con material `piel` (UV + `morphTargets` con `extras.targetNames`: `peso_menos/mas`, `musculo_menos/mas` y `<region>_menos/_mas`).
- Malla `Prenda` (material `ropa`) con atributos `_ENLACE` y `_PESOS` (3 vértices de piel + pesos baricéntricos).
- Material `ojo` (opcional) para los ojos.

Para añadir una región medible: campo nuevo en `Medicion`, entrada en `data/regiones.ts` y un plano + morph en `build-avatar.mjs`.
