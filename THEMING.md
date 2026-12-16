# THEMING — inyectar tu propio look & feel en Milpa

> El contrato de theming de `@milpa/design`. La parte legible por máquina vive en
> [`theme.contract.json`](./theme.contract.json) (**generado** desde los tokens + los pares del
> gate — no se edita a mano). Este documento es la parte para humanos: cómo un plugin (o una app)
> reemplaza el diseño — desde un retoque de marca hasta un design system completamente propio —
> sin `!important`, sin guerras de especificidad, y sin romper el quality floor.

## 1. Qué es

Milpa separa **sistema** de **piel**. El sistema (layout, estados ARIA, a11y, motion contract) es
de todos; la piel (color, tipografía, radios, sombras, animaciones) es tuya si la querés. La
costura entre ambos es un contrato: `theme.contract.json` declara qué tokens debe proveer un
theme, qué pares de contraste deben cumplir AA, y qué invariantes sobreviven a cualquier swap.
El mecanismo de inyección (DI) lo resuelve el framework; este paquete garantiza que **cualquier
CSS que cargues después gana** — eso es todo lo que un theme necesita.

## 2. Cómo funciona la cascada

Todo el CSS publicado por `@milpa/design` vive en capas nombradas, declaradas en este orden en
cada archivo:

```css
@layer milpa.tokens, milpa.motion, milpa.primitives, milpa.components, milpa.artifacts, milpa.layouts;
```

La regla de oro: **el CSS sin layer (o en una capa posterior) del consumidor/plugin SIEMPRE gana —
sin `!important`, sin guerras de especificidad.** Es la plataforma la que lo garantiza: las
declaraciones sin capa tienen prioridad sobre cualquier capa, con cualquier especificidad.

```css
/* tu-app.css — cargado después de los bundles de Milpa */
@import "@milpa/design/css";
@import "@milpa/design/motion.css";
@import "@milpa/design/primitives.css";
@import "@milpa/design/components.css";

/* esto GANA, aunque .mui-btn--primary tenga más especificidad adentro: */
.mui-btn--primary { border-radius: 0; }
```

Nota sobre `!important`: el contrato reduced-motion de `milpa-motion.css` conserva su
`!important` **dentro** de la capa — y en el modelo de capas, un `!important` con capa le gana
incluso al `!important` sin capa. Traducción: nada de lo que inyectes puede animar en contra del
usuario. Es a propósito.

## 3. Nivel 1 · Retokenizar (cambiar de piel)

El swap más barato y el que cubre el 90% de los casos: redefinís custom properties y **todo** el
sistema cambia de piel — layout, estados, a11y y reduced-motion quedan intactos, y `data-theme`
dark/light sigue funcionando.

```css
/* skin "mi-marca" — solo tokens, cero CSS estructural */
:root, [data-theme="dark"] {
  --accent: #7FD1AE;          /* tu acento */
  --accent-hover: #A3E0C6;
  --accent-active: #5CB890;   /* recordá: los fills llevan auto-borde = -active */
  --accent-text: #7FD1AE;
  --focus: #7FD1AE;
  --font-heading: 'Inter', system-ui, sans-serif;
  --font-body: 'Inter', system-ui, sans-serif;
  --radius-base: 0.25rem; --radius-md: 0.375rem; --radius-lg: 0.5rem;
  --dur-base: 150ms;          /* tu cadencia */
}
[data-theme="light"] {
  --accent: #1B7A52; --accent-hover: #14603F; --accent-active: #0E4A30;
  --accent-text: #14603F; --focus: #14603F;
}
```

Qué debés cumplir: los pares de `contrast.pairs` que toquen los tokens que redefinís (el gate es
por tema — validá dark Y light). Qué no podés romper: los `invariants`.

## 4. Nivel 2 · Reskin (reemplazar la piel de una pieza)

Además de tokens, traés CSS propio que reemplaza la apariencia de cualquier `mui-*` o suma
componentes tuyos. Al no llevar layer, gana siempre:

```css
/* mi primary con esquinas duras y sombra propia */
.mui-btn--primary {
  border-radius: 0;
  box-shadow: 4px 4px 0 var(--accent-active);
  border-color: var(--accent-active);   /* la regla del auto-borde se respeta */
}
.mui-btn--primary:hover { translate: -1px -1px; }
```

Mantené los hooks semánticos: los estados se estilizan vía atributos (`[disabled]`,
`[aria-busy]`, `[aria-selected]`…) — si tu reskin usa clases de estado, rompés el contrato de
introspección que los agentes y el framework consumen.

## 5. Nivel 3 · Reemplazo total (tu propio design system)

No importás `primitives.css`/`components.css`/`artifacts.css`/`layouts.css` y traés los tuyos
(tu propio motion system incluido). Seguís siendo un ciudadano de Milpa si cumplís
`theme.contract.json`:

- **`requiredTokens`** — proveés los tokens semánticos con esos nombres (color, type, space,
  radius, z-index, motion, elevation, size, effect). Son la lingua franca: cualquier pieza de otro plugin que
  caiga en tu página se pinta con TU piel a través de ellos.
- **`contrast.pairs`** — tus valores pasan los mismos pares AA, en dark y light.
- **`invariants`** — verbatim del contrato:
  1. *reduced-motion parity: every animated affordance has a non-animated equivalent (see motion/milpa-motion.css contract)*
  2. *focus-visible: interactive elements show a visible :focus-visible outline (--focus) >= 3:1 against its background*
  3. *data-theme: `<html>` always carries data-theme="dark" | "light", never absent*
  4. *gold is never a solid fill in light theme (light primary = ghost)* — aplica al theme
     default de Milpa; si tu paleta no usa el oro, tu equivalente es: tu primario debe contrastar
     como fill o volverse ghost, el gate te lo dice.

## 6. Validación

```bash
npm run verify:theme -- mi-skin.css
npm run verify:theme -- mi-receta.json
npm run verify:theme -- --contrast=standard
npm run verify:theme -- --contrast=high
npm run verify:theme -- --high-contrast tokens/skins/cristal.json
```

Sin ruta, el comando verifica las cinco recetas. Al pasar una receta JSON valida su
forma cerrada y la prueba en dark y light. Si omitís el perfil de contraste,
usa el de cada receta o `standard` para una piel CSS. `--high-contrast` y
`--contrast=high` son equivalentes.

Las pieles CSS estándar usan los 193 pares base. Los temas paramétricos y
las pruebas de contraste alto incluyen también `contrast.morphPairs`. Son
176 pares en dark y 173 en light por receta. Cada par declara `min` y `high`.
El perfil alto aplica los umbrales de producto de la sección 9. La conformidad
WCAG de una página completa requiere evaluar su contenido y su interacción.

El validador aplica dos controles definidos en `theme.contract.json.validation`.

1. **`hard` — contraste WCAG AA.** Todos los pares de `contrast.pairs` cumplen su umbral, en
   dark y en light, sobre la paleta resultante (valores del skin sobre los defaults de Milpa).
   El parser entiende color con alpha — `#RRGGBB`, `#RRGGBBAA`, `rgb()`/`rgba()` — no solo hex
   plano. Si un token de la paleta resultante es TRANSLÚCIDO (alpha < 1, típicamente `--surface`
   o `--surface-raised` en un glass skin), el gate lo COMPONE sobre `--bg` — el fondo efectivo de
   ese tema — antes de medir el contraste; si el `fg` del par también es translúcido, se compone
   sobre el `bg` ya compuesto. `--bg` mismo es la referencia de composición y el contrato exige
   que sea OPACO (`invariants`): si `--bg` resuelve con alpha < 1 en cualquier tema, el gate falla
   de una — no hay contra qué componer un fondo que a su vez es transparente. Sale con código 1
   si algún par (compuesto o no) falla, o si `--bg` no es opaco.
   **Caveat de honestidad:** el gate solo conoce `--bg` como fondo de referencia. Si tu glass
   flota en producción sobre un backdrop más ocupado que un color sólido (una imagen, un
   gradiente, contenido que se desplaza detrás), el contraste EFECTIVO ahí puede ser peor que el
   que reporta el gate — sanity-checkeá manualmente el contraste sobre esos backdrops más ruidosos
   antes de shipear un glass skin.
2. **`form` — buena forma de los tokens no-color que el skin fija.** Cualquier `--token` de los
   grupos `type` / `space` / `radius` / `zIndex` / `motion` / `elevation` / `size` / `effect` que el skin
   declare se valida por TIPO y no-vacío (p. ej. `--dur-base` debe ser un `<time>`, `--font-body`
   no puede quedar vacío, `--border-width` debe ser un `<length>`) — ver `validation.form.types`
   para la tabla completa por grupo. Sale con código 1 si algún token declarado está mal formado.

Lo que un PASS **no** garantiza: **completitud** (un skin parcial que no toca un grupo es válido
igual — lo que no fijás se hereda de Milpa) ni **magnitudes con buen gusto** (un `--dur-base:
5000ms` bien formado pasa el gate aunque sea una animación pésima; eso es criterio humano, no
contrato). Tampoco parsea los internals de una función CSS: `verify-theme` valida los tokens
no-color por FORMA (tipo + no-vacío), así que un valor como `calc(...)`/`min(...)` se acepta como
length-expression bien formada sin chequear su aritmética. Para CSS, el lector de Nivel 1
acepta valores literales en `:root`, `[data-theme]` y `[data-contrast]`. No ejecuta la cascada
del navegador, selectores complejos, consultas de medios ni expresiones de color con `var()`.

Es la implementación de referencia de lo que `coa` correrá al instalar un plugin con theme
propio: **nada se siembra sin contrato — tampoco un theme.**

**Ejemplo vivo:** el skin "Nopal" (`proof/themed-skin.css`, 12 tokens de color + radios +
cadencia, 193/193 en el gate, 0 malformados) vistiendo el blog completo en `proof/themed.html`
— nivel 1 por link, nivel 2 en su `<style>` sin layer. Fixtures del gate de forma:
`proof/skins/broken-skin.css` (3 tokens mal formados → FAIL) y
`proof/skins/valid-partial-skin.css` (skin parcial bien formado → PASS). Fixture de
translucidez: `proof/skins/glass-broken-skin.css` (`--surface` translúcido oscuro compuesto
sobre un `--bg` claro incumple el umbral). Ver también la piel translúcida válida
`proof/skins/glass-skin.css` y la receta [Cristal](tokens/skins/cristal.json).

## 7. Qué NO hacer

- **No** uses `!important` para pelearle a las capas — no lo necesitás (ya ganás) y rompés la
  historia para el siguiente plugin.
- **No** acerques tu verde de marca al verde de success (~150°): los estados semánticos deben
  seguir distinguiéndose de tu identidad.
- **No** conviertas el oro en fill sólido en light si usás la paleta Milpa (queda ilegible — por
  eso el primario light es ghost).
- **No** rompas la paridad reduced-motion: si tu motion system anima, el contrato global debe
  seguir neutralizándolo bajo `prefers-reduced-motion` y `data-reduced-motion="true"`.
- **No** estilices estados con clases (`.active`, `.is-open`): el hook de estilo ES el atributo
  ARIA/nativo. Tu theme se integra a un ecosistema que se introspecciona por contratos.

## 8. Tipografía — heading / body / serif / mono

Desde 0.7.0 (**«la piel»**) el bundle ya no referencia un solo token de fuente: hay cuatro,
uno por rol. Los cuatro **heredan el mismo stack por default**
(`'Space Grotesk', system-ui, sans-serif` — `'Space Mono', ui-monospace, monospace` para mono),
así que no tocar nada te deja exactamente donde estabas; overridear uno solo te da una piel
tipográfica distinta sin tocar CSS estructural.

| Token | Rol | Dónde se usa |
| --- | --- | --- |
| `--font-heading` | Títulos | `h1..h6`, `.mui-*__title` (card/drawer/modal/dialog/section), valores display/hero (`.mui-stat__value`), el wordmark de marca (`.mui-sidebar__brand`, `.mui-docs__brand`), eyebrows con voz display |
| `--font-body` | Cuerpo + UI | botones, inputs, labels, nav, badges, tabs, breadcrumbs, tooltips, celdas de tabla, captions/meta — todo lo que no es un título |
| `--font-serif` | Prosa · citas | `.mui-prose` (y sus `blockquote`/encabezados anidados) y `.mui-quote`. Por default hereda `var(--font-body)` — es una palanca de override, no un tercer stack por defecto |
| `--font-mono` | Datos/código | `.mui-code`, `.mui-kbd`, badges de versión, valores tabulares — sin cambios en 0.7.0 |

`--font-display` **sigue existiendo** como alias de compatibilidad hacia atrás
(`--font-display: var(--font-heading)`, declarado en `dist/milpa-tokens.css`): si tu propio CSS
(fuera del paquete) todavía lo referencia, sigue resolviendo. El bundle de Milpa en sí (primitives
/ components / artifacts / layouts) ya NO lo usa en ningún selector — cada regla apunta al tier
correcto de la tabla de arriba.

### Cómo cargar fuentes

**El paquete no distribuye archivos de fuente.** Los cuatro tokens caen a `system-ui` /
`ui-monospace` si no cargás nada — a propósito: cero peso de red por default, cero FOIT/FOUT que
no pediste, y funciona igual de bien detrás de un theme que nunca toca tipografía. Cargar Space
Grotesk / Space Mono (o lo que elijas) es 100% responsabilidad del consumidor.

**Self-host (recomendado — sin dependencia de terceros en runtime):**

```css
/* fonts.css — cargado ANTES de referenciar los tokens, en tu app */
@font-face {
  font-family: 'Space Grotesk';
  src: url('/fonts/space-grotesk-latin-400.woff2') format('woff2');
  font-weight: 400 500;   /* si el woff2 es variable, un solo @font-face cubre el rango */
  font-style: normal;
  font-display: swap;     /* texto visible con el fallback mientras carga */
}
@font-face {
  font-family: 'Space Mono';
  src: url('/fonts/space-mono-latin-400.woff2') format('woff2');
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}

:root {
  --font-heading: 'Space Grotesk', system-ui, sans-serif;
  --font-body:    'Space Grotesk', system-ui, sans-serif;
  --font-mono:    'Space Mono', ui-monospace, monospace;
}
```

**Alternativa `<link>` (más simple, depende de un host externo):**

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;700&family=Space+Mono&display=swap" rel="stylesheet">
```

(el `:root` de arriba con los tres tokens sigue haciendo falta — el `<link>` solo trae los
archivos, los tokens deciden dónde se usan.)

### Ejemplo — overridear solo `--font-body`

Cambiás la voz de cuerpo/UI/prosa a una serif editorial y dejás los títulos intactos en Space
Grotesk — cero CSS estructural, un solo token:

```css
:root, [data-theme="dark"], [data-theme="light"] {
  --font-body: 'Georgia', 'Times New Roman', serif;
  /* --font-serif no se toca: por default hereda --font-body, así que
     .mui-prose y .mui-quote cambian de voz junto con el resto del cuerpo.
     Si quisieras que SOLO prosa/citas cambien (dejando botones/inputs/nav
     en el stack original), overrideá --font-serif en vez de --font-body. */
}
```

## 9. Dynamic UI y SafeThemeMorph

La [guía de integración](DYNAMIC-UI.md) describe el adaptador de navegador y la entrada de `ui:theme:set`. El [esquema JSON](lat/schemas/safe-theme-morph.v1.json) se genera desde `axes` en [theme-morph.mjs](tokens/theme-morph.mjs). Estos siete grupos corresponden a los doce controles del personalizador.

| Grupo | Cómo afecta al sistema |
| --- | --- |
| `mode` | El primario siempre lleva contorno sobre fondo claro, incluida la franja de oro de 55° a 105°. Las tintas de relleno se comprueban en reposo, hover y activo. |
| `density` | `compact`, `comfortable` y `spacious` multiplican los pasos hasta `--space-8` por 0.8, 1 y 1.25. Los mínimos correspondientes de `--control-min` son 32, 40 y 50 píxeles con escalado en rem. |
| `contrast` | `standard` usa 4.5 para texto y 3 para límites de interfaz. `high` usa 7 para texto, 5.5 para texto atenuado y 4.5 para límites. El generador también reserva 7 para el texto atenuado. |
| `palette` | El acento se expresa en grados. Los niveles de croma parten de 0.09, 0.145 o 0.20. Los neutros son cálidos, neutros o fríos. La tinta de marca secundaria gira alrededor de 115° con una amplitud de 3°. Éxito permanece a 150°. |
| `geometry` | `none`, `subtle`, `rounded` y `pill` ajustan los radios de `xs` a `2xl`. Los bordes admiten 0.5, 1 y 2 px. La pareja `cool` + `hairline` activa Cristal, con superficies translúcidas y desenfoque. |
| `typography` | `grotesk-mono`, `system-sans` y `editorial-serif` resuelven las cuatro familias de la sección 8. `sm`, `md` y `lg` escalan el texto por 0.92, 1 y 1.08. |
| `chrome` | `sidebar`, `rail` y `topbar` reservan 16, 4.5 y 0 rem laterales en escritorio. `reducedMotion: true` pone duraciones y esperas a cero. El CSS respeta la preferencia del sistema de forma independiente. |

### Derivación de color

La referencia parte de OKLCH, busca el mayor croma reproducible en sRGB y cuantiza a bytes. Si el color no alcanza su objetivo de contraste contra el peor fondo aplicable, busca la luminosidad más próxima que lo cumpla. Para un relleno comprueba también su tinta. Tanto el ajuste de gama como el de luminosidad usan 16 iteraciones. Las fórmulas y el redondeo son comunes al selector, al generador y a las pruebas.

El paquete exporta [21 casos de referencia](dist/theme-reference.json) en `@milpa/design/theme-reference`. Cada caso contiene un identificador, la entrada normalizada y los tokens esperados. La [prueba de paridad](DYNAMIC-UI.md#paridad-del-generador-php) compara la salida de otra implementación con estos datos.

`--secondary` conserva una distancia angular mínima de 30° respecto a `--success` en los colores resultantes. Las seis series de datos mantienen sus matices de referencia y rotan para empezar por el más cercano al acento. La permutación es estable entre modos. Las pruebas controlan la separación en OKLab de cada serie y su variante activa con simulaciones de protanopía, deuteranopía y tritanopía. Acompañá el color con etiquetas, símbolos o estilos de línea.

### Recetas de partida

- [Tierra & Oro](tokens/skins/tierra-oro.json) es el valor por defecto del objeto paramétrico. El CSS base sin receta mantiene las rampas DTCG históricas.
- [Cal & Olivo](tokens/skins/cal-olivo.json) combina encabezados editoriales, navegación horizontal y superficies claras.
- [Obsidiana Alta](tokens/skins/obsidiana-alta.json) usa alto contraste, densidad compacta, esquinas rectas y riel lateral.
- [Nopal](tokens/skins/nopal.json) interpreta la piel del blog con acento vivo, neutros puros y radio cero. Los estilos particulares del blog y los tiempos a medida quedan fuera de los ejes cerrados.
- [Cristal](tokens/skins/cristal.json) activa la combinación fría de borde fino. El fondo de referencia sigue siendo opaco.

Para una interfaz sin generación de recetas completa, `data-density` y `data-contrast="high"` en la raíz activan las variantes que ya incluye `dist/milpa-tokens.css`. Cuando se genera una receta, sustituí en la misma operación el bloque completo y los atributos de la raíz para que reflejen los mismos valores.
