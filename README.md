# Milpa Design System · `@milpa/design`

> **La cara visual del framework [Milpa](https://milpa.lat).** Tokens dark-first, motion, y
> contratos de componente introspectables. *Siembra módulos, cosecha aplicaciones.*

Repo hermano del framework **Milpa** (core PHP + CLI `coa`). Este paquete se desarrolla y
**versiona por separado** y el framework lo **consume por versión** (`@milpa/design@x.y.z`) — así
ambos avanzan en paralelo sin pisarse. La costura entre los dos es un **contrato**: los tokens
(DTCG) + los `*.contract.json` de cada componente. *(Milpa aplicado a sí mismo.)*

- **Framework / plan maestro:** `VISION.md` (repo `teamx` / futuro `github.com/getmilpa`).
- **La constitución de este DS:** [`DESIGN.md`](./DESIGN.md) — léela primero. Describe el *alma* y
  las reglas, no solo los valores.

## Dynamic UI v2 · 0.10.0

La [guía de integración](DYNAMIC-UI.md) reúne los contratos de diseño y movimiento, las recetas y dos pantallas declarativas verificables con el runtime PHP. El [catálogo generado](dist/component-catalog.json) permite descubrir las 90 piezas por propósito, clase, capa y versión, recorrer 112 relaciones de composición y consultar qué patrones de movimiento usa cada una.

- **Composición** con grid, paneles, fichas, métricas, filtros, tablero e historial. Calendario y agenda comparten controles y estados con galerías, comercio, comunidad y planes. [Investigación de patrones](docs/dynamic-ui-v2-research.md).
- **Movimiento** con 30 patrones de interacción, entrada, espera, confirmación y salida. Los estados usan HTML y ARIA. El módulo opcional conserva la identidad visual entre actualizaciones de listas y columnas.
- **Temas** con cinco [recetas JSON](tokens/skins), doce controles y perfiles de contraste estándar y alto. El host puede generar el bloque de tokens en el servidor.
- **Prueba interactiva** en [Agenda](http://localhost:4321/proof/dynamic-ui-v2.html), [Movimiento](http://localhost:4321/proof/dynamic-ui-v2.html#movimiento) y [Contratos](http://localhost:4321/proof/dynamic-ui-v2.html#contratos) al correr `npm run proof`. Para abrir la demo sin servidor genera `build/dynamic-ui-v2.html` con `npm run proof:offline`.

Las versiones anteriores y sus pruebas de referencia siguen descritas en el [historial](CHANGELOG.md).

## Estructura

```
tokens/milpa-tokens.json    # DTCG — FUENTE DE VERDAD
dist/                       # CSS, preset Tailwind y catálogo generados por npm run build
motion/                     # contrato de movimiento, CSS y adaptador de reordenamiento
primitives/                 # el grano: Button, Input, Field, controles… (+ *.contract.json)
components/                 # el frijol: Card, Table, Modal, Shell admin, commerce… (+ *.contract.json)
artifacts/                  # el elote: Code, Terminal, Chart, Prose, Api, Search, versionado… (+ *.contract.json)
layouts/                    # la parcela: Docs shell, Hero, Pricing, Faq, Footer, MediaGrid, Lightbox… (+ *.contract.json)
tokens/theme-morph.mjs      # referencia paramétrica de SafeThemeMorph
tokens/skins/               # las cinco recetas
lat/schemas/                # esquemas de componentes y temas
examples/dynamic-ui/        # entradas para component:define y screen:declare
theme.contract.json         # contrato generado con ejes, recetas, pares y umbrales
THEMING.md                  # cómo un plugin inyecta su look & feel (3 niveles, cascade layers)
logo/                       # kit: símbolo Grano, wordmark grano-i, lockups, app icon
proof/                      # battle-tests: admin, docs, blog, commerce, gallery, saas, themed
DESIGN.md                   # la constitución
HANDOFF.md                  # brief para retomar el trabajo (otra sesión/agente)
```

## Uso

```bash
npm i @milpa/design    # versión publicada
```
```css
@import "@milpa/design/css";             /* tokens semánticos (dark-first) */
@import "@milpa/design/motion.css";      /* el viento + contrato reduced-motion */
@import "@milpa/design/primitives.css";  /* el grano: mui-btn, mui-input, … */
@import "@milpa/design/components.css";  /* el frijol: mui-card, mui-table, mui-shell, … */
@import "@milpa/design/artifacts.css";   /* el elote: mui-code, mui-chart, mui-prose, … */
@import "@milpa/design/layouts.css";     /* la parcela: mui-docs, mui-hero, mui-pricing, … */
```
```js
// tailwind.config.js
export { default } from "@milpa/design/tailwind";
```
El `<html>` **siempre** lleva `data-theme` (`"dark"` | `"light"`).

## Theming y movimiento

El CSS publicado vive en `@layer milpa.*`. Un plugin puede sobrescribir tokens, vestir una pieza o aportar su propio sistema siguiendo [THEMING.md](THEMING.md). Para comprobar un tema local usá `npm run verify:theme -- mi-skin.css` o `npm run verify:theme -- --contrast=high mi-receta.json`.

La referencia de `@milpa/design/theme-morph` ofrece `normalizeMorph`, `morphTokens`, `morphCss` y `applyMorph`. Para comparar resultados en otro lenguaje, el paquete incluye [ejemplos de entrada y salida](dist/theme-reference.json) en `@milpa/design/theme-reference`.

Para actualizar una colección con claves estables consultá `animateMorph` y `reorderKeyed` en `@milpa/design/motion`. El CSS ya cubre los cambios de estado, incluida la reducción de movimiento del sistema operativo y de la aplicación.

## Desarrollo

```sh
npm run build          # regenera dist, el contrato de tema y el esquema paramétrico
npm test               # contraste, contratos, capas, generación, temas y movimiento
npm run test:palettes  # barrido de matices de 0° a 360°
npm run proof          # http://localhost:4321/proof/dynamic-ui-v2.html
npm run proof:offline  # HTML portátil con fuentes, ilustraciones y contratos
npm run verify:package # empaqueta y prueba las exportaciones desde un consumidor temporal
```

El build y los controles de CI usan Node, npm y tar. No requieren instalar dependencias en el repositorio. Para trabajar sobre las fuentes editá el DTCG, el generador o los contratos y volvé a ejecutar el build. CI detecta cambios manuales en los archivos generados. La [guía de integración](DYNAMIC-UI.md) explica las pruebas opcionales de navegador, Live Web y App Runtime.

## Licencia

[Apache-2.0](./LICENSE) — alineada con el core (VISION.md D10).
