# Milpa — Design System

> **DESIGN.md — la constitución.** Léelo primero. No describe pixeles: describe el *alma*, las
> reglas y la gobernanza con las que se construye toda la UI de Milpa. Las herramientas (Claude
> Design, Claude Code) y los agentes deben construir con el **por qué**, no copiando lo de encima.
>
> Tagline: **Siembra módulos, cosecha aplicaciones.**

---

## 1. Alma — la idea raíz

Una **milpa** no es un cultivo, es un *sistema*. Policultivo: las tres hermanas — maíz, frijol y
calabaza — crecen juntas y se nutren entre sí. Y, clave: la milpa es **agricultura determinista y
cultivada**, no maleza silvestre. Orden que produce abundancia.

Ese es el framework, y por extensión su design system. El concepto rector es **crecimiento
cultivado**: obtienes UI extensible que crece rápido *porque* el sistema es determinista y está bien
estructurado debajo.

**La tensión que define todo lo visual:** precisión de infraestructura de IA × calidez de la milpa.
Dark-first, geométrico, sistemático (el lado máquina) — con alma mesoamericana cálida y auténtica
(el lado tierra). El grid de granos de la mazorca es la firma geométrica.

**Cómo debe sentirse cada pantalla:** precisa, cálida, determinista. Módulos que componen. Nada
decorativo sin propósito. Movimiento que *germina y se asienta*, nunca rebota.

**Anti-patrones (prohibido):** folclore literal (sombreros, pastiche de códice, mascota-elote),
gradientes ruidosos, sombras dramáticas, "diversión" que rompa la sobriedad. La milpa se expresa por
**sistema y geometría**, no por adorno.

Mapa metáfora → arquitectura (el corazón conceptual):

| Hermana   | Rol técnico         | En el design system           |
|-----------|---------------------|-------------------------------|
| Maíz      | núcleo / kernel     | foundations (tokens)          |
| Frijol    | plugins (eventos)   | components que componen        |
| Calabaza  | contratos / validación | gobernanza que protege      |

**La raíz — por qué Milpa es Milpa.** El nombre no salió de un brainstorm: salió de un campo real.
El padre de **Rodrigo Vicente** — el creador de Milpa — fue agricultor en San Francisco del Mar
(Oaxaca, México), el primero de la región en
apostarle al mango donde todos sembraban sorgo o vivían de la pesca. Los primeros injertos los
sembró su hijo, a los doce años, con una **coa** (el escarbahoyos): raíz dura abajo para aguantar
más fruta, rama productiva injertada arriba. Años después, el tiempo respaldó la apuesta: veinte hectáreas de
ataulfo y tommy. Y la lección que financia todo esto la dio él, pagando un curso de ensamblaje de
PCs: *"yo no sé de computadoras, pero sí sé de carros: si compras uno, vale la pena invertir en
aprender a arreglarlo."* De ahí baja el sistema entero, como principio y no como decoración:

- **El injerto es la arquitectura** — raíz determinista, aburrida a propósito, que aguanta; ramas
  (módulos) que dan el fruto. La abundancia crece *encima* del core, no adentro.
- **La coa es la herramienta** — la CLI se llama así porque con una coa se sembraron los injertos
  reales. La herramienta con la que siembras es parte de la historia, no un accesorio.
- **La lección del carro es el contrato** — lo que es tuyo debes poder entenderlo y repararlo. Por
  eso el framework se explica a sí mismo y nada se siembra sin contrato.
- **Apostar distinto** — mango donde todos veían sorgo. El tiempo respalda las apuestas bien
  sembradas.

---

## 2. Fundamentos de marca

**Logotipo.** Símbolo **Grano**: la letra M cosechada de una rejilla 5×5 de granos de maíz (muchos
módulos → una identidad). Mono-oro a propósito; el secundario (verde olivo) NO entra en el logo. Detalle firma: el punto
de la `i` del wordmark es un grano. Respeto mínimo = 1 módulo. Tamaño mínimo del símbolo = 16 px.
Assets vectorizados en el kit (`/logo`). **En HTML el wordmark se usa SOLO como vector del kit**
(la `i` va sin punto; el grano ES el punto, en `oro-300` constante — nunca `var(--accent)`, nunca
trucos tipográficos): snippet oficial en `logo/README.txt`.

**Tipografía — la dualidad humano⇄agente.**
- **Display / UI:** Space Grotesk (medium, tracking ≈ −2%, minúsculas para el wordmark). Grotesque
  técnica para la marca.
- **Código / CLI / labels:** Space Mono. La mono para la máquina.

**Voz.** Clara y directa · precisa (los términos significan algo) · terrenal y cálida · con orgullo
de raíz, sin disfraz. Léxico: sembrar, cultivar, cosechar, germinar, raíz, terreno, semilla. CLI:
**`coa`** — el bastón plantador / *huictli*, la herramienta con que se siembra la milpa (*siembra
módulos*). El wordmark `milpa` es la marca; `coa` es el comando.

---

## 3. Sistema de color

**Filosofía:** dark-first. Marca = **oro** (el grano cosechado) + **olivo** (la milpa viva que
germina); neutro = **tierra**; semánticas = **success/warning/danger** + **cielo** (info).
Generadas en **OKLCH**: los pasos buscan uniformidad perceptual pero están afinados a mano en los
extremos — el paso `900→950` se estira a propósito para dar un fondo profundo dark-first; **no
asumas ΔL constante**.

| Rampa   | Ancla            | Rol                                  |
|---------|------------------|--------------------------------------|
| tierra  | `950 #17120D` · `100 #ECE6D8` (cal) | neutro cálido: fondos, superficies, texto |
| oro     | `300 #E8B14C`    | acento / marca (primario)            |
| olivo   | `700 #566D19` · `500 #85A143` | secundario / marca fría: el verde vivo de la milpa |
| cielo   | `700 #1E63B2`    | info (semántico — **NO** es la marca) |
| success | `400 #5EC478` (green) | éxito                           |
| warning | `400 #F78A47` (calabaza/orange) | aviso                 |
| danger  | `400 #FF7F71` (chile/red) | error / destructivo         |

### Reglas duras (gobernanza — aprendidas con sangre)

Estas reglas son **innegociables**; los valores hex exactos son un *baseline a refinar en el canvas*.

1. **Superficies en dark = elevaciones contenidas.** `bg`→`surface`→`surface-raised` = `tierra
   950→900→800` (neutro-cálido oscuro): elevación sutil pero **visible** (ΔL≈0.10 OKLCH / contraste
   ~1.4:1) — **nunca** saltos a marrón claro (eso se ve "lodoso"). Buena parte de la definición la
   dan los **bordes**, no solo la luminancia.
2. **Los acentos cambian de paso según el tema, para mantener contraste:**
   - Oro: **fill claro en dark** (`oro-300` + tinta oscura). En **light el oro NO va como fill
     sólido** — no contrasta sobre crema (boundary 1.6:1 medido). El primario en light es **ghost**:
     borde `oro-600` + texto `oro-700` (4.9:1). Como *texto/ícono* en light, oro usa `oro-700`.
     *Alcance:* la regla veta el oro como fill de **componente con tinta encima** (botones, chips);
     como **indicador gráfico** sin texto y con ≥3:1 verificado (subrayado de tab, fill de
     progress), `oro-600` (= `--accent` light) sí está sancionado: 3.4:1 sobre crema, 3.9:1 sobre
     el track `surface-raised` (pares en el gate).
   - Verde (olivo, secundario): **claro en dark** (`olivo-400/500`), **profundo en light** (`olivo-700/800`).
   - Info (cielo): **claro en dark** (`cielo-400`), **profundo en light** (`cielo-700`).
   - Danger: **más oscuro en light** (`danger-700`); `on-danger` se invierte (tinta oscura en dark,
     clara en light). Igual `on-secondary` para el fill verde.
3. **Todo par texto/UI cumple WCAG AA:** 4.5:1 texto normal, 3:1 boundary de componente. (Set
   base de 193 pares en `scripts/contrast-pairs.mjs`.) El contraste alto de Dynamic UI
   comprueba 7:1 para texto, 5.5:1 para texto atenuado y 4.5:1 para límites de controles.
   La referencia paramétrica mantiene también el texto atenuado en 7:1.
4. **Botones sólidos llevan un auto-borde sutil** (un paso más oscuro de su propio color) para
   definir el boundary, sobre todo en light.
5. **El verde (olivo) es marca fría / secundario** y **cielo es solo `info`** — ninguno compite con
   el oro como acción primaria.
6. **El verde de marca (olivo, hue ~124°) vive lejos del verde de `success` (~150°)** para no
   confundir marca con éxito. La derivación paramétrica mantiene al menos 30° entre
   el secundario y el color de éxito al cambiar de acento.

### Tokens semánticos

Estructura: `primitivos (rampas 50–950)` → `semánticos (rol)` con override por tema. Dark es el
default (`:root` **y** `[data-theme="dark"]`); light se activa con `[data-theme="light"]`. Convención:
`<html>` **siempre** lleva `data-theme` (nunca ausente) para que las utilidades `dark:` de Tailwind
matcheen. Ver `milpa-tokens.css` / `.json` (DTCG) / `tailwind.config.js`. Roles: `bg, surface,
surface-raised, overlay, border-subtle, border, border-strong, text, text-secondary, text-muted,
text-on-accent, on-danger, on-secondary, accent (+hover/active/subtle/text), secondary
(+hover/active/subtle/border/text), success/warning/danger/info (+bg/border), focus`. `secondary`=olivo,
`info`=cielo; 0.2.0 suma `syntax-*` (highlighting) y `viz-1..6 (+-active)` (charts). Todos los
pares verificados WCAG AA (193/193, `npm test`).

---

## 4. Sistema de motion — "el viento"

El lenguaje es **crecimiento cultivado**: las cosas **germinan y se asientan** (rise + fade + settle).
Determinista y sutil, igual que el framework — **nunca** rebota como caricatura.

**Tres niveles:**
- **micro** — feedback de estado (hover/press/toggle/focus). CSS/Web Animations, token-driven, rápido.
- **macro** — entradas y transiciones. Rise + fade con stagger.
- **choreography** — secuencias orquestadas con **GSAP + ScrollTrigger** (técnica frame-sequence
  estilo Apple para el hero).

**Momento firma:** el **logo ensamblándose** — los granos asentándose en la M al hacer scroll. La
tesis de marca hecha movimiento: muchos módulos → una identidad. Muy sutil.

**Tokens:** durations (`instant→deliberate`), 4 easings — `standard`, `settle`, **`grano`**
(`cubic-bezier(.16,1,.3,1)`, expo-out, el gesto de ensamblar/germinar), `in` — `stagger`, `rise`.
El [contrato de movimiento](motion/contract.json) reúne disparadores, tokens y alternativas
estáticas. Los contratos de las piezas enlazan esos patrones desde `motion.patterns`. Una
pieza estática puede delegar el movimiento en sus controles hijos.

- **Interacción.** Responder a la pulsación en 120 ms. Una selección, un cambio de etapa o
  la apertura de una sección deben quedar claros al terminar la transición.
- **Actualización.** Reservar la entrada para contenido nuevo y el resalte para el dato que
  cambió. Mantener quietos los campos editables y las filas sin cambios. Durante un envío
  conservar las dimensiones del control y anunciar el resultado en texto.
- **Continuidad.** Al ordenar, conservar los nodos por clave e interpolar sólo los desplazados.
  La API opcional `animateMorph` admite una lista o varias columnas. Para permutar las filas
  de una lista editable, `reorderKeyed` mantiene conectada la que contiene el foco.
  El renderer decide el orden final y gestiona el foco si desaparece una fila.
- **Secuencia.** El primer montaje puede escalonarse de 40 en 40 ms hasta un máximo de
  120 ms de demora. No volver a reproducir el conjunto tras cada respuesta del servidor.
- **Preferencias.** Respetar `prefers-reduced-motion: reduce` o
  `data-reduced-motion="true"` desde el primer dibujo y también a mitad de una transición.
  Toda operación funciona con el contenido directamente en su posición final.

La [guía de integración](DYNAMIC-UI.md) muestra el uso con Milpa Live. El módulo de
movimiento mantiene además la configuración de GSAP para secuencias de marca.

---

## 5. Foundations (referencia)

- **Spacing:** escala base-4 (`--space-*`).
- **Radius:** `none → xs/sm/base/md/lg/xl/2xl → full`. Base = `0.5rem`. Granos = `rx ≈ 0.25 × lado`.
- **Elevation:** sombras tuneadas por separado para dark y light (`--shadow-sm/base/md/lg`).
- **Z-index:** escala ordenada — `dropdown 1000 → sticky → backdrop → drawer → modal → popover →
  toast → tooltip 1700`.
- **Tipografía:** escala `2xs → 6xl`, line-heights, pesos, tracking, y estilos compuestos
  (`display, heading, body, caption, code`). Ver `milpa-tokens.*`.

---

## 6. Gobernanza — cómo se opera el sistema

**Arquitectura por capas** (se construye de abajo hacia arriba, por dependencia):

```
Surfaces    · la cosecha   → landing (GSAP), admin dashboard, dev-bar, marketplace, ecommerce, blog
Patterns    · la milpa     → LoginForm, Chat, Kanban, Gallery, Timeline, Calendar, Profile, …
Components  · el frijol     → Card, Modal, Drawer, Toast, DataTable, Autocomplete, Form, …
Primitives  · el grano      → Button, Input, Select, Switch, Checkbox, Radio, Badge, Tooltip, …
Foundations · el suelo      → color ✓, type, spacing, radius, elevation, z-index, motion ✓
```

**La regla de entrada — nada entra al design system solo por verse bien.** Entra porque:

1. **nació en un caso real** (un proof, un producto, la academia — no un mood board);
2. **apareció al menos dos veces** o tiene alta probabilidad de repetirse;
3. **puede describirse con contrato** (si no cabe en un `*.contract.json`, no es una pieza — es
   una composición del consumidor);
4. **pasa gates** (AA, gobernanza, capas, drift);
5. **puede consumirse desde el paquete publicado sin hacks** (por versión, por CDN o npm, sin
   parches del consumidor).

Precedentes del pipeline completo: `mui-header` (0.3.0 — cuatro proofs lo re-inventaban con
prefijo propio) y el cluster almácigo (0.9.0 — la galería de Academy lo inventó como `wb-*`).
Ese es el camino: **caso real con prefijo propio → repite → spec → contrato + gates → paquete.**

**El mapa del ecosistema — tres palabras.** La taxonomía de capas de arriba es para quien
*construye* el sistema; hacia afuera, el ecosistema se explica con tres roles, y cada nombre
propio del proyecto vive dentro de uno:

```
Milpa Design   = el LENGUAJE visual
  Primitives · piezas base                        → foundations + primitives (el suelo, el grano)
  Patterns   · reutilizables con comportamiento    → components + artifacts (el frijol, el elote)
  Recipes    · composiciones productivas/educativas → layouts + proofs/surfaces (la parcela, la cosecha)

Milpa Live     = el RUNTIME de render (framework: milpa/live · live-web — HTML/TUI/ANSI)
  consume el lenguaje; no lo define

Milpa Academy  = la APLICACIÓN / el laboratorio
  consume Patterns + Recipes · produce candidatos nuevos (con prefijo propio, p.ej. wb-*)
```

**La regla del laboratorio:** *Academy puede inventar patrones. Design System decide cuáles
sobreviven.* Lo que Academy (o cualquier consumidor) inventa vive en su prefijo propio hasta
pasar la regla de entrada; el design system no persigue novedades — las cosecha cuando maduran.

Si este mapa está claro, la complejidad es arquitectura. Si no, es niebla.

**El contrato de componente — Milpa aplicado a sí mismo.** Nada entra al sistema sin su contrato:
un spec **legible por máquina** que declara `props, variantes, estados, slots, tokens consumidos,
requisitos de a11y y comportamiento de motion`. Es **introspectable**: un humano *o un agente* puede
ensamblar UI sabiendo exactamente qué expone cada pieza, sin adivinar. Plantilla de referencia:
`milpa-button.contract.json` y `milpa-input.contract.json`.

**Quality floor (obligatorio para que cualquier pieza pueda shippear):**
- Contraste **AA** (4.5 texto / 3:1 UI).
- Paridad **light/dark**.
- Paridad **reduced-motion**.
- Navegable por **teclado**, con `:focus-visible`.
- Label / `aria` correctos (`aria-invalid`, `aria-busy`, `aria-describedby`, etc.).

**Visibilidad.** Mantener la semántica de `[hidden]` aun cuando una pieza use flex, grid
o cambie de presentación en otro ancho de pantalla. Las cuatro capas de piezas sitúan
sus reglas en la subcapa `base`. La regla compartida para `mui-*` con `[hidden]` queda en
la capa padre con prioridad sobre esa subcapa. Un selector específico como
`.mui-stack[hidden]` también puede expresar la intención local. Los estilos del host
deben preservar la misma garantía.

**Naming:** clases `mui-*`; tokens `--{categoría}-{nombre}`; contratos `{componente}.contract.json`.

**Cascada y theming (0.2.0):** todo CSS publicado declara el orden canónico
`@layer milpa.tokens, milpa.motion, milpa.primitives, milpa.components, milpa.artifacts, milpa.layouts;`
y envuelve sus reglas en su propia capa (governance lo verifica). El CSS sin layer del
consumidor/plugin SIEMPRE gana — ese es el mecanismo de inyección de look & feel, en tres niveles
(retokenizar / reskin / reemplazo total) documentados en `THEMING.md`. El contrato ejecutable es
`theme.contract.json` (**generado**: tokens requeridos + pares AA como datos + invariantes);
`scripts/verify-theme.mjs` es el validador de referencia. Los tokens `--syntax-*` (highlighting,
AA sobre `--syntax-bg`) y `--viz-*` (+ sus `-active`, paleta categórica colorblind-safe) son
semánticos de la **paleta cerrada** — nacen de las rampas, como todo.

**Orden de construcción:** foundations → primitivas → componentes → artefactos → layouts →
superficies (los casos de uso son *proofs* compuestos, no CSS nuevo). El par de referencia
(Button + Input) ya fija el patrón; el resto es repetición disciplinada bajo el mismo molde.

**Taxonomía de los tres headers (0.3.0 — la plaza).** El sistema tiene tres barras superiores,
cada una en su capa y con su contrato, y **no se mezclan entre sí**:
- **`mui-topbar`** (`components/`) — el shell **admin**: parte del dashboard, vive con Sidebar/Rail.
- **`mui-docs__topbar`** (`layouts/`, dentro de `mui-docs`) — el shell de **documentación
  versionada**: switcher de versión, search ⌘K, pager.
- **`mui-header`** (`layouts/`) — el header **público/marketing**: barra + off-canvas móvil +
  variante `--overlay` sobre un hero. Consumido por landing, blog, saas, gallery y commerce.

Los tres comparten el mismo lenguaje de off-canvas (`[data-nav-open]` en el root, `aria-expanded`
en el toggle, scrim `aria-hidden`) pero **no se sustituyen entre sí** — cada uno resuelve un
contexto de navegación distinto (admin / docs / sitio público).

**Invariante del overlay:** `mui-header--overlay` nace transparente sobre el hero y se solidifica
(fondo + blur + borde) al recibir `[data-scrolled]` — pero el contrato **asume un hero
oscuro/sólido** para que el texto quede AA mientras está transparente. Sobre un hero fotográfico
(imagen/video arbitrario) el gate **no puede garantizar contraste**: es responsabilidad del
consumidor añadir su propio scrim (velo semi-opaco) sobre la foto antes de que el texto del header
la cruce. Sin scrim, `--overlay` sobre foto es un uso indebido del contrato, no un bug del gate.

---

## 7. Cómo usar este documento

- **Para Claude Design / Claude Code:** este es el cerebro de marca. Los archivos de tokens y
  contratos son la **fuente legible por máquina**; este `DESIGN.md` es la **intención**. Construye con
  el alma y las reglas, no solo con los valores.
- **Para agentes:** los contratos son introspectables. Respeta el quality floor; no shippea nada que
  no lo cumpla.
- **Sobre los valores:** los hex y números son un *baseline*. Las **reglas** de la sección 3 y el
  quality floor son lo durable; el pulido visual fino se hace en el canvas, con ojo humano.

---

## Apéndice — mapa de archivos

| Archivo                          | Qué es                                            |
|----------------------------------|---------------------------------------------------|
| `tokens/milpa-tokens.json`        | **fuente de verdad** — tokens W3C DTCG (Style Dictionary/Tokens Studio) |
| `dist/milpa-tokens.css`           | salida CSS (dark-first + override light) — **generada** desde el JSON (`npm run build`), drift-gated en CI |
| `dist/tailwind.config.js`         | preset Tailwind: rampas + alias semánticos + radius/sombras/z/easings — **generado** |
| `scripts/build-tokens.mjs`        | generador de `dist/` (cero deps) + drift gate (`--check`) |
| `scripts/verify-governance.mjs`   | gate estructural: token-purity, contratos válidos y coherentes |
| `motion/milpa-motion.css`         | primitivas de motion + contrato reduced-motion    |
| `motion/milpa-motion.js`          | animateMorph, reorderKeyed, preferencias de movimiento y configuración de GSAP |
| `motion/contract.json`          | Patrones de movimiento con sus alternativas estáticas |
| `dist/component-catalog.json`   | Índice generado de las cuatro capas de piezas |
| `tokens/theme-morph.mjs` + `tokens/skins/` | Referencia de SafeThemeMorph y recetas |
| `lat/schemas/` | Esquemas de componente y de tema |
| `DYNAMIC-UI.md` + `examples/dynamic-ui/` | Guía de integración y entradas de operaciones PHP |
| `proof/dynamic-ui-v2.html` | Academia, tablero, comunidad, galería, planes, movimiento y catálogo |
| `proof/milpa-ds-proof.html`       | página de prueba visual (storybook v0)            |
| `proof/milpa-admin-proof.html`    | battle-test del panel admin (shell + componentes compuestos, dark/light) |
| `scripts/verify-contrast.mjs`     | gate WCAG AA (`npm test`) — consume los pares de `contrast-pairs.mjs` (193 checks) |
| `scripts/contrast-pairs.mjs`      | los pares AA **como datos** + `LAYER_ORDER` — única fuente para el gate y `theme.contract.json` |
| `scripts/verify-theme.mjs`        | validador de referencia de themes inyectados (`npm run verify:theme`) |
| `theme.contract.json`             | contrato de theming — **generado** (tokens requeridos + pares + invariantes) |
| `THEMING.md`                      | los 3 niveles de inyección de look & feel (cascade layers) |
| `primitives/milpa-primitives.css` | *el grano*: Button, Field, Input, Textarea, Select, Checkbox, Radio, Switch, Badge, Kbd, Avatar, Spinner, Progress, Divider, Disclosure, Chip, Meter, Segmented, LiveStatus, LiveError — **el molde vive en el header del archivo** |
| `primitives/milpa-*.contract.json`| contratos de las primitivas (plantilla: `milpa-button.contract.json`) |
| `components/milpa-components.css` | *el frijol*: Tooltip, Menu, Card (+`__media`), Stat, Empty, Skeleton, Table, Pagination, Tabs, Breadcrumbs, Alert, Toast, Modal, Drawer, Shell/Sidebar/Topbar/PageHeader, Byline, Calendar, Agenda, KpiStrip, Kv, FilterBar, Board, StateTrack, Timeline, Entry, Thread + commerce (ProductCard, Price, Rating, MediaGallery, CartLine) |
| `components/milpa-*.contract.json`| contratos de los componentes (comportamiento JS del consumidor en `a11y.behavior`) |
| `artifacts/milpa-artifacts.css`   | *el elote*: Code (tokens `--syntax-*`), Terminal, CodeGroup, Chart (`--viz-*`), Quote, Callout, Api, Steps, FileTree, Prose, Toc, Search + kit de versionado (VersionSwitcher, VersionBanner, Changelog) + el almácigo didáctico (Plot, Pipeline, Gate, Replay — 0.9.0) |
| `layouts/milpa-layouts.css`       | *la parcela*: Docs (shell de documentación versionada), Header (el header público — barra + off-canvas + overlay), Page/Section/Container, Stack, Cluster, Grid, Split, Hero, FeatureGrid, CtaBand, Pricing, Faq, Testimonial, Footer, MediaGrid, Lightbox |
| `proof/docs.html` · `blog` · `commerce` · `gallery` · `saas` · `almacigo` | battle-tests de casos de uso — compuestos SOLO del sistema |
| `proof/themed.html` + `themed-skin.css` | la prueba del contrato de theming: el blog con el skin "Nopal" (193/193) |
| `logo/*`                          | kit de logo: símbolo Grano, wordmark grano-i, lockups h/v, app icon (mono-oro) |

*Milpa · milpa.lat · getmilpa.com · milpahq.com*
