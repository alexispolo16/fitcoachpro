# Avatar 3D de medidas corporales

Pestaña **Medidas 3D** (entrenador: `/app/alumnos/:id?tab=medidas3d`, edita; alumno: `/alumno/progreso?tab=medidas3d`, solo lectura).

## Qué es, y qué no es

- Un **humano 3D real** en GLB: la malla base `hm08` de [MakeHuman](https://github.com/makehumancommunity/makehuman)
  (**CC0**, `LICENSE.ASSETS.md`), con 14 500 vértices, piel PBR, ojos y ropa interior deportiva. Dos modelos (masculino y femenino),
  adulto joven en pose A, con los brazos separados unos 35°.
- La forma del cuerpo sale de los _morph targets_ de MakeHuman (peso y 14 medidas) y se **ajusta para que cada región mida exactamente
  los centímetros registrados**: el motor corta la malla con el plano de la región, calcula el perímetro real y resuelve el morph.
- **No mide a nadie.** Las medidas las introduce el entrenador (o el usuario) con una cinta métrica. El modelo es ilustrativo; no es un
  escaneo ni infiere medidas a partir de fotos. Una medición automática sería un módulo aparte (fotos calibradas o escaneo 3D).
- **La figura la decide la ficha del alumno** (campo «Sexo», obligatorio): hombre → modelo masculino, mujer → modelo femenino. No hay
  selector manual; si una ficha antigua no tiene sexo, se muestra el masculino y se avisa con un enlace para completarla.
- **Sin límites prácticos en las medidas.** Los morph targets de MakeHuman cubren un rango acotado, así que después de ajustarlos el motor
  aplica una **deformación radial suave por región** (escala la sección alrededor de su eje, con transición progresiva) hasta que el
  perímetro medido coincide con el registrado. Sirve igual para una persona muy delgada que para una con obesidad mórbida (hay dos alumnos de
  ejemplo, Roberto Cáceres y Rosa Mejía). Los topes de validación son amplios (p. ej. cintura 30–330 cm, muslo 20–170 cm, peso hasta 500 kg).
  Cada región se mide solo con su propia parte del cuerpo (el tronco sin los brazos, cada pierna sin la otra), así que el inflado no confunde
  contornos que se tocan. Solo se avisa si se pide más de 4× el tamaño del modelo base.
- Otros límites: es un modelo genérico y neutro, sin musculatura individual, sin cabello ni cejas. Con datos incoherentes entre regiones
  vecinas (p. ej. cintura 250 cm y abdomen 125 cm, a 3 cm de distancia) la silueta se ve forzada, porque el modelo respeta cada número.
- Si se necesita un nivel de realismo mayor (músculo individual, rostro, manos con dedos articulados), se sustituye el GLB por un modelo
  profesional con licencia siguiendo el contrato de `tools/avatar/README.md`; el resto del módulo no cambia.

## Instalación y uso

```bash
npm install
npm run dev                      # http://localhost:5173 → Alumnos → un alumno → «Medidas 3D»
```

Los GLB ya están en `public/models/`. Para regenerarlos: `pip install pillow && npm run avatar:todo` (Node ≥ 22.18). Ver `tools/avatar/README.md`.

### Probarlo

1. Entra como `entrenador@demo.com` / `Demo1234`, abre un alumno y la pestaña **Medidas 3D**.
2. Arrastra para girar, rueda o pellizco para acercar; usa **Frente / Espalda / Izq. / Der.**.
3. Toca una cinta sobre el cuerpo (o cualquier punto del cuerpo: se elige la región más cercana) o una medida de la lista.
4. Lee **Cómo medir**, escribe un valor en cm y pulsa **Guardar/Actualizar**: el modelo se deforma en vivo con el borrador.
5. **Fecha de evaluación → Nueva evaluación…** para registrar una fecha nueva. **Comparar con** dibuja la otra fecha como silueta translúcida y
   muestra el cambio (sin juzgar si subir o bajar es bueno).
6. Como `alumno@demo.com` la misma pestaña es de solo lectura.

```bash
npm test                         # incluye motor de medidas, corte de malla, regiones e historial
```

## Arquitectura

```
src/modules/avatar/
  data/regiones.ts      esquema extensible de las 14 regiones: campo, anatomía, punto exacto y cómo colocar la cinta
  data/medidas.ts       historial, valores por fecha, cambio neutro y decisión de guardado (actualizar o crear)
  engine/corte.ts       corte malla–plano → contornos y perímetro           (puro, probado)
  engine/motor.ts       resuelve los morph targets para alcanzar cada medida (puro, probado)
  engine/seleccion.ts   región más cercana a un clic; normales soldadas        (puro, probado)
  engine/cargar.ts      extrae datos del GLB y valida su contrato
  scene/AvatarCanvas.tsx  React Three Fiber: cuerpo, prenda, cintas, marcadores, etiquetas, cámara y vistas
  ui/AvatarMedidas.tsx    contenedor: estado (selección, vista, fechas, borradores) que no se pierde al cambiar de vista
  ui/{BarraControles,PanelRegiones,DetalleRegion,LimiteErrores}.tsx
tools/avatar/           pipeline que construye los GLB (descarga CC0 → texturas → GLB con morph targets)
```

- **Carga diferida**: Three.js y el GLB (~1,8 MB) solo se descargan al abrir la pestaña (`React.lazy` + `Suspense`, con indicador de carga). El
  service worker de la PWA los cachea la primera vez (`runtimeCaching`).
- **Errores**: `LimiteErrores` captura fallos de WebGL o del archivo y permite reintentar. Sin mediciones se explica qué hacer.
- **Datos**: `Medicion` ganó `cuelloCm`, `hombrosCm` y `abdomenCm`; nuevo `PATCH /mediciones/:id` para guardar una sola medida
  (`docs/API_CONTRACT.md`). Pantorrilla se guarda en `piernaIzqCm`/`piernaDerCm`.
- **Extender**: una medida nueva = campo en `Medicion` + entrada en `data/regiones.ts` + plano y morph en `tools/avatar/build-avatar.mjs`.

## Medidas y cómo medirlas

El panel muestra, por región, la **región anatómica**, el **punto exacto de medición** y **cómo colocar la cinta** (no son lo mismo: p. ej. el
abdomen se mide a la altura del ombligo y la cintura en la parte más estrecha del tronco). Ver `data/regiones.ts`.
