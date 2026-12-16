# Dynamic UI v2 · Guía de integración de `@milpa/design` 0.10.0

Esta guía conecta la definición de palabras, las pantallas, los temas y el movimiento. La academia de ejemplo permite cambiar de fecha, reservar un lugar, simular una respuesta tardía, comparar planes y consultar los contratos.

```sh
npm run build
npm test
npm run proof
```

Abre [la agenda](http://localhost:4321/proof/dynamic-ui-v2.html), [el laboratorio de movimiento](http://localhost:4321/proof/dynamic-ui-v2.html#movimiento) o [el catálogo](http://localhost:4321/proof/dynamic-ui-v2.html#contratos). Para compartir una copia sin servidor, `npm run proof:offline` genera `build/dynamic-ui-v2.html` con los recursos y las licencias integrados. Los ejemplos interactivos mantienen los datos en memoria. Recargar restablece el escenario.

En **Movimiento → Simular agente**, escribe una nota o selecciona parte del texto. A los tres segundos la sesión pasa al primer lugar y puedes seguir escribiendo. Si cambias de campo antes de la actualización, el foco permanece en el que elegiste. El agente y la latencia se simulan localmente.

El **catálogo** ofrece 185 ejemplos con el tema elegido. Cada vista usa un marco aislado que permite los controles nativos y bloquea scripts, envíos de formularios y enlaces del fragmento. Las imágenes que corresponden a la aplicación usan una ilustración de muestra. El código y el JSON descargable conservan el original.

## Qué consulta el agente

| Recurso del paquete | Propósito |
| --- | --- |
| [`@milpa/design/catalog`](dist/component-catalog.json) | Descubrir 90 piezas por nombre, propósito, capa, versión, estado, clase, ruta del contrato, composición y movimiento. |
| [Contrato de componente v1](lat/schemas/component-contract.v1.json) | Validar la anatomía, los estados, las instrucciones de accesibilidad, el movimiento y los ejemplos. |
| [`@milpa/design/motion/contract`](motion/contract.json) | Resolver cada identificador de `motion.patterns` a un disparador, tokens y alternativa estática. Una lista vacía remite a la guía particular del componente. |
| [`@milpa/design/theme`](theme.contract.json) | Consultar grupos de tokens, opciones cerradas, valores por defecto, recetas, pares de contraste y umbrales. |
| [`@milpa/design/theme-reference`](dist/theme-reference.json) | Verificar otra implementación con 21 casos de entrada normalizada y salida esperada, sin ejecutar JavaScript en el consumidor. |
| [SafeThemeMorph v1](lat/schemas/safe-theme-morph.v1.json) | Validar el objeto de entrada de `ui:theme:set`. Cada nivel rechaza claves desconocidas. |
| [Ejemplos](examples/dynamic-ui) | Usar palabras y pantallas aceptadas por las primitivas actuales de Milpa. |

El catálogo de diseño describe lo que el paquete sabe dibujar. Para saber qué puede declarar una aplicación, consulta `screen:types` en esa aplicación. Los nombres registrados pueden diferir de los de CSS. Por ejemplo, `stack` con `direction: "horizontal"` se dibuja como `.mui-cluster`. Los ejemplos HTML en los contratos son material para el renderer. Las operaciones del agente reciben datos tipados.

### Encontrar una composición

1. Busca una necesidad como «calendario», «precios» o «foro» en el catálogo. El buscador admite varias palabras y omite los acentos.
2. Abre **Piezas sugeridas** para recorrer `composes`. Por ejemplo, `thread` puede usar `byline`, que a su vez admite `avatar`. El enlace **Se usa en** recorre la relación inversa. La consulta `usa:badge` encuentra las piezas que incluyen `badge` directamente.
3. Consulta la anatomía y los ejemplos para elegir los elementos necesarios. Las 112 relaciones son sugerencias de composición. El tipo de cada slot, los permisos y las operaciones disponibles los determina el runtime. Evita expandir automáticamente todos los hijos.
4. En contratos anteriores, `composes` puede mezclar nombres e instrucciones. A partir de 0.10.0 cada entrada se resuelve por `name` y las instrucciones pasan a `compositionNotes`. La compilación rechaza ciclos y referencias sin destino.

Todos los contratos de 0.10.0 declaran `motion.patterns`, incluso si la lista está vacía. Su presencia activa las comprobaciones adicionales de nombres, teclado y ARIA del esquema v1. Los archivos anteriores sin esa propiedad se pueden seguir leyendo con el mismo esquema.

## Dos pantallas sin marcado

Cada archivo es la entrada completa de la operación indicada. Las tres definiciones se aplican en orden para que el grafo sea acíclico. La segunda y la tercera pueden intercambiarse.

| Orden | Operación | Entrada |
| --- | --- | --- |
| 1 | `component:define` | [status-label](examples/dynamic-ui/words/status-label.json) traduce una clave cerrada con `badgeMap`. |
| 2 | `component:define` | [training-session](examples/dynamic-ui/words/training-session.json) anida la etiqueta, una ficha y el progreso del programa. |
| 3 | `component:define` | [membership-summary](examples/dynamic-ui/words/membership-summary.json) reutiliza la etiqueta y da formato monetario al precio. |
| 4 | `screen:declare` | [training](examples/dynamic-ui/screens/training.json) muestra la lista de espera. Al omitir `state` usa `confirmed` y desaparece el aviso mediante `visibleWhen`. |
| 5 | `screen:declare` | [membership](examples/dynamic-ui/screens/membership.json) muestra la cuota y dos paneles. Con `state: "expired"` incluye el aviso de renovación. |
| 6 | `ui:theme:set` | Por ejemplo, [Obsidiana Alta](tokens/skins/obsidiana-alta.json). También se puede usar el JSON descargado desde el personalizador. |

Para verificar este recorrido con una instalación local del runtime y sus dependencias de Composer, usa `npm run verify:runtime -- ../getmilpa-app-runtime`. La prueba crea una aplicación temporal, define las palabras, inicia otra sesión y verifica respuestas HTTP 200. Con un actor local de prueba y el estado emitido por cada pantalla dirige dos peticiones PSR-7 a `POST /live` para cerrar el panel y seleccionar otra pestaña. Después prueba las cinco recetas. Requiere la extensión DOM de PHP y las dependencias de desarrollo del runtime, incluido `milpa/auth`. La aplicación temporal usa la versión de los renderers que tenga instalada.

## Cómo elegir las piezas

| Necesidad | Composición | Estado que conserva la aplicación |
| --- | --- | --- |
| Agenda de una academia, cita o turno | `calendar` + `agenda` + `meter` + `kv` en `split` | Fecha civil, zona, límites de cupo, reserva personal y cancelación de la sesión. Un grupo lleno puede aceptar espera. |
| Consulta operativa | `filter-bar` + `chip` + `kpi-strip` + `stat` + `table` | Filtros, contador, paginación y significado de las tendencias. Una bajada de tiempo de entrega puede ser favorable. |
| Solicitudes, pedidos o CRM | `board` + `card` + `state-track` + `timeline` | Transiciones permitidas, terminales, autor y hora. Mostrar alternativas disponibles sin presentar todas como pasos obligatorios. |
| Noticias, blog, búsqueda o directorio | `grid` + `entry` + `cluster` | Titular como enlace principal, medio opcional y acciones independientes. Usar `thread` para respuestas anidadas finitas. |
| Galería y comercio | `grid` + `product-card` + `price` + `segmented` | Variante, disponibilidad, precio anterior, moneda y acciones de guardar o abrir. |
| Oferta comercial | `hero--showcase` + `pricing--horizontal` + `table--compare` | Periodo elegido, importe equivalente, cargo real y condiciones. La facturación corresponde al servidor. |
| Selección y detalle | `segmented` para una opción excluyente, `tabs` para paneles, `disclosure` para contenido plegable | Nombres e identificadores estables, control del foco y atributos nativos o ARIA sincronizados. |

La [investigación de patrones](docs/dynamic-ui-v2-research.md) detalla los casos reales y las decisiones de composición.

## Movimiento que acompaña al cambio

Los estilos responden a `open`, `hidden`, `aria-selected`, `aria-current`, `aria-pressed` y `aria-busy`. Una actualización ordinaria de texto mantiene su posición. Para pedir énfasis existe un vocabulario optativo.

| Intención | Uso | Tiempo base |
| --- | --- | --- |
| Pulsación o selección | Botones, opciones, pestañas y filtros responden al estado del control. | 120 ms |
| Desplegar o confirmar | `details`, paneles, día elegido y etapa actual. | 200 ms |
| Entrada | `data-motion="enter"` en el contenido recién montado. | 320 ms y 8 px |
| Secuencia | `data-motion="stagger"` en el contenedor y `data-milpa-key` en hijos directos visibles. | 40 ms entre hijos con un máximo de 120 ms de demora |
| Cambio puntual | `data-motion="change"` en el dato modificado. El precio de un plan usa un fundido local. | 480 ms en el caso general |
| Espera | `aria-busy="true"` en el control o la zona que cambia. Para tiempo desconocido, `data-indeterminate="true"` sin porcentaje. | Ciclo de 720 ms en el indicador de espera y 1440 ms en el progreso |
| Reordenar | `animateMorph` envuelve una única mutación síncrona. | 320 ms |
| Cierre | El diálogo devuelve el foco al cerrar. Si el motor admite `overlay` y `allow-discrete`, el dibujo se desvanece. | 120 ms |

Para reordenar una lista editable, el host puede preparar el orden antes de actualizar los atributos de cada fila. El módulo es opcional y funciona sin GSAP.

```js
import { animateMorph, reorderKeyed } from '@milpa/design/motion';

function updateRows(currentList, incomingList) {
  return animateMorph(currentList, () => {
    if (!reorderKeyed(currentList, incomingList)) return false;
    return window.MilpaLive.morph(currentList, incomingList);
  });
}
```

Un renderer que usa `insertBefore` para mover la fila enfocada puede desconectarla antes de comprobar qué campo está activo. En ese intervalo el valor remoto podría sustituir la edición local. `reorderKeyed` mueve a los hermanos de esa fila sin desconectarla. Funciona también con movimiento reducido. La prueba con Live Web ofrece un valor remoto distinto al del campo activo y comprueba que se conserven el foco, la selección y el valor local.

El adaptador acepta una permutación de hijos directos con claves únicas, los mismos tipos de elemento y espacios de sangría opcionales. Devuelve `false` sin cambiar la lista si hay altas, bajas, claves ambiguas o contenido mixto. En ese caso el host debe reconciliar los cambios con los borradores y decidir qué hacer si se eliminó el elemento en edición. Si el renderer ya resuelve el foco, puede usar `animateMorph` directamente. Ninguna de estas funciones resuelve conflictos de versiones ni confirma una escritura en el servidor.

1. Conserva la misma etiqueta, el nodo y una `data-milpa-key` única y estable por hijo directo. Para una tabla pasa el `tbody`. El índice de posición cambia al ordenar y resulta inadecuado como clave.
2. Distingue los hijos conservados de los que se insertan. Reserva `stagger` para el primer montaje. Retira la intención puntual antes de reproducirla de nuevo. El helper mide desplazamientos, preserva el retorno de la mutación y deja al renderer el foco y la eliminación.
3. Durante un envío, conserva el texto y el tamaño del control. Gestiona los envíos duplicados en el host. Al responder actualiza una región `.mui-live-status[role=status]` o `.mui-live-error[role=alert]`. Puedes reservar entre dos y cuatro líneas con `data-lines`. Si hay una acción de reintento, incluye `.mui-live-error--retry` desde la primera respuesta. Reserva dos líneas y un botón que puede saltar de fila. Un mensaje más largo seguirá creciendo. Mantén intacta la selección si el usuario ya cambió de ficha.
4. Para un `details` local conserva `open` entre respuestas. Para un estado gobernado por el servidor usa `data-milpa-controlled="true"`. Un grupo de `details` con el mismo `name` comparte la apertura exclusiva.
5. La reducción se activa con el sistema operativo **o** `data-reduced-motion="true"` en un ancestro. La elección de la aplicación nunca anula la del sistema. `reducedMotionFor(element)` consulta ambas en cada cambio. `prefersReducedMotion` mantiene la instantánea de arranque por compatibilidad. Sin Web Animations el cambio de DOM se aplica una vez y se muestra directamente.

En TUI mantén el orden de lectura, cantidades, fechas, estado, acciones permitidas y mensajes textuales. Una flecha, una animación o un color por sí solos no identifican un resultado.

Para un tablero, `animateMorph([listaDeOrigen, listaDeDestino], moverTarjeta)` mide los hijos de ambas listas antes y después. Conserva el mismo nodo y su clave al cambiarlo de columna. Si usas `append`, vuelve a enfocar el botón después de moverlo. La demo del tablero del repositorio (`proof/dynamic-ui-v2/board.mjs`) mantiene también la fila de la vista de tabla y evita nuevas transiciones desde el estado terminal.

### Explorar patrones

En **Movimiento → Curvas y patrones**, selecciona un patrón para ver su disparador, duración, curva y alternativa estática. El gráfico muestra el avance vertical en función del tiempo horizontal. La diagonal representa velocidad constante. La cámara lenta multiplica por cuatro la duración de la muestra. **Ver piezas** filtra los contratos por el identificador exacto. En el catálogo también se puede escribir `motion:reorder` o `motion:press`.

## Tema de una aplicación

El contrato tiene **siete grupos y doce controles** al contar `chrome`, como en el objeto de PHP. Recibe solo los campos que quieras especificar. Los demás se completan con [Tierra & Oro](tokens/skins/tierra-oro.json). Rechaza claves extra, nombres CSS libres, valores fuera de las opciones y matices fuera de 0–360. Un cambio parcial sobre una receta activa requiere conservar los campos que deban seguir vigentes.

```js
import { normalizeMorph, morphTokens, morphCss, applyMorph } from '@milpa/design/theme-morph';

const spec = normalizeMorph({
  mode: 'light',
  palette: { accentHue: 87.5 },
  chrome: { navStyle: 'rail', reducedMotion: false }
});

// En el servidor se pueden obtener los valores o el bloque completo.
const tokens = morphTokens(spec);
const sheet = morphCss(spec);

// Adaptador de navegador opcional para <style id="theme-tokens"></style>.
applyMorph(document.getElementById('theme-tokens'), spec);
```

Sirve los tokens base y las cinco hojas publicadas en orden. Reserva un único bloque al final para la receta, dentro de `@layer milpa.tokens`. Cambia el bloque completo al aplicar otra receta, en especial al volver de un tema con movimiento reducido. Si el host usa una política de estilos con nonce, aporta ese atributo en la etiqueta reservada. `applyMorph` valida antes de tocar el DOM y resuelve fondo y texto juntos al invertir el modo. El servidor puede emitir directamente los siguientes atributos de `html`.

| Valor del objeto | Atributo | Ejemplo |
| --- | --- | --- |
| `mode` | `data-theme` | `dark` |
| `density` | `data-density` | `comfortable` |
| `contrast` | `data-contrast` | `standard` |
| `chrome.navStyle` | `data-nav-style` | `sidebar` |
| `chrome.reducedMotion` | `data-reduced-motion` | `false` |

El selector de la demo usa el mismo adaptador que el paquete. El botón de exportar entrega el objeto para `ui:theme:set`. El SSR puede replicar la derivación descrita en [THEMING.md](THEMING.md) sin cargar el módulo en el cliente.

## Entrega a Live y Live Web

La compilación de componentes concatena las capas `motion`, `primitives`, `components`, `artifacts` y `layouts`. El host sigue entregando los tokens y las fuentes aparte. Los scripts de verificación de este repositorio operan en carpetas temporales y dejan intactos los repositorios vecinos.

| Punto de integración | Estado comprobable y siguiente cambio en el consumidor |
| --- | --- |
| `SafeThemeMorph` | PHP acepta y normaliza las cinco recetas y un matiz fraccionario. El verificador enumera los tokens ausentes y los valores que difieren. Alinear color, series, geometría, tipografía, densidad y tiempos con `morphTokens`. La aceptación del objeto por sí sola no garantiza paridad visual. |
| `StackComponent` y `PrimitivesHtmlRenderer` | El renderer actual utiliza `--sm`, el valor base y `--lg`. Ampliar las opciones de ambos extremos para `none`, `xs`, `xl`, `baseline`, `around` y `evenly`. Mantener `data-wrap` y `data-dividers`. |
| `disclosure` | La salida existente con `.mui-faq__item` sigue funcionando. Para la pieza independiente usar `details.mui-disclosure` con `summary.mui-disclosure__trigger`, cuerpo, metadatos y chevron opcionales. Conservar `name` y `data-milpa-controlled`. |
| `callout` | `--note` y `--tip[data-tone="success"]` siguen cubiertos. Migrar a `--info` y `--success` cuando corresponda, dejando `--tip` en el color de marca. |
| `badge`, `progress` y `tabs` | Añadir las opciones de tamaño, grupo, orientación y espera al esquema y al renderer. El progreso indeterminado omite `aria-valuenow`. En pestañas verticales usar flechas arriba y abajo. |
| Piezas adicionales | Registrar cada tipo que la aplicación vaya a exponer, con validación de props y slots, salida HTML y equivalente TUI. Los contratos contienen ejemplos y los requisitos de interacción. |
| Actualizaciones | Emplear claves de identidad, estado de espera y regiones de anuncio persistentes. El adaptador de reordenamiento es optativo. La aplicación decide qué respuesta es vigente antes de mutar el DOM. |

## Verificación reproducible desde el repositorio

```sh
npm run build
npm test
npm run verify:theme -- --contrast=high
npm run verify:theme -- --high-contrast tokens/skins/cristal.json
npm run test:palettes
npm run proof:offline
npm run verify:package

# Instalaciones vecinas con dependencias de Composer
npm run verify:live-web -- ../getmilpa-live-web
npm run verify:runtime -- ../getmilpa-app-runtime
```

`verify:package` usa npm y tar para generar `build/milpa-design-0.10.0.tgz` y comprobar los puntos de entrada desde un directorio temporal. El archivo se puede instalar localmente como cualquier paquete npm.

`verify:live-web` ejecuta el builder PHP dos veces, vuelve a comprobar con `--check`, valida los cinco SHA-256 y compara las entradas con PHP si existe `vendor/milpa/live`. Como segundo argumento acepta la ruta del paquete extraído de `npm pack`.

### Paridad del generador PHP

El archivo [theme-reference.json](dist/theme-reference.json) trae las cinco recetas en ambos modos y perfiles de contraste, más una con matiz fraccionario, radio `pill` y movimiento reducido. Para cada registro, pasa `spec` a `SafeThemeMorph::fromArray` y compara su salida `tokens()` con `tokens`. Los valores son cadenas CSS. El archivo contiene los cambios que se aplican sobre la hoja de tokens base.

La prueba ordinaria verifica la entrada normalizada y el espaciado compartido e informa las diferencias. Para exigir también que PHP emita cada clave de referencia con exactamente el mismo valor, usa la comprobación estricta.

```sh
npm run verify:live-web -- ../getmilpa-live-web --require-theme-parity
```

Esta variante requiere `vendor/milpa/live` y falla mientras haya diferencias. Muestra el primer caso que difiere para cada token. Los valores extra del host se permiten. El número de claves afectadas se calcula sobre la unión de los 21 casos.

### Esquemas y comprobaciones en navegador

El validador opcional `verify:schemas` usa Ajv 8 y JSON Schema 2020-12. Acepta como argumento adicional el directorio de una versión anterior extraída para comprobar compatibilidad. Para la prueba en navegador instala Playwright, sus binarios y axe-core. Las rutas se resuelven con Node. En una máquina con las dependencias de sistema de esos navegadores se puede mantener la instalación fuera del repositorio.

```sh
qa=$(mktemp -d)
npm install --prefix "$qa" --no-save playwright axe-core ajv@8
"$qa/node_modules/.bin/playwright" install chromium firefox webkit
export NODE_PATH="$qa/node_modules"
npm run verify:schemas
npm run verify:proof -- --audit --live-web=../getmilpa-live-web
npm run verify:proof -- --firefox --offline --audit --live-web=../getmilpa-live-web
npm run verify:proof -- --webkit --audit --live-web=../getmilpa-live-web
```

La prueba base sirve recursos locales en memoria. `--offline` usa la copia portátil sin red. `--live-web` añade HTML producido por PHP y ejecuta `MilpaLive.morph` sobre nodos reales. `--audit` recorre pantallas, diálogos y temas en dos anchos con axe-core, y revisa el desbordamiento entre 320 y 1440 px. Además monta los ejemplos estáticos de todos los contratos en ambos modos y perfiles, sin ejecutar scripts ni descargar imágenes. Al servir el repositorio también verifica la búsqueda, el menú de versiones y la demo del almácigo.

El recorrido funcional incluye la última plaza bajo un filtro, el cambio de ficha o fecha durante un envío, el doble clic, la navegación por teclado, el movimiento entre columnas y la interrupción de animaciones desde el sistema y la aplicación. Hay 96 combinaciones de orden, foco y sangría para la edición en vivo. La emulación de colores forzados comprueba que sigan visibles la selección, el progreso, la espera, la sección actual y el control de movimiento. Es independiente del perfil de contraste de Milpa.

En la agenda, el resumen y los recuentos del calendario corresponden a sesiones activas. La lista también muestra las canceladas y las identifica en el total de resultados. El navegador de prueba usa el huso horario de Tokio para comprobar que el del recinto, Ciudad de México, gobierna la fecha. Se cubren el cambio de año, un febrero de cuatro semanas y el 29 de febrero de 2028. Complementa estas pruebas con lectores de pantalla y datos de producción.
