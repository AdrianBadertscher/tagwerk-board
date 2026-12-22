# Tagwerk

![Captura de Tagwerk](Tagwerk-Board.png)

[🇬🇧 English](README.md) | [🇩🇪 Deutsch](README.de.md) | [🇫🇷 Français](README.fr.md) | [🇮🇹 Italiano](README.it.md) | [🇵🇱 Polski](README.pl.md) | [🇪🇸 Español](README.es.md) | [🇳🇱 Nederlands](README.nl.md) | [🇨🇿 Čeština](README.cs.md)

---

Pruébalo en vivo: [https://adrianbadertscher.github.io/tagwerk-board/](https://adrianbadertscher.github.io/tagwerk-board/)

Tu tablero Kanban personal. Tus datos se quedan en tu dispositivo. Sin más.

Tagwerk es un tablero Kanban privado y local-first, construido por completo con HTML, JavaScript y CSS — sin servidor, sin cuentas, sin nube, sin paso de compilación. Abre los archivos y funciona. Tus tareas nunca abandonan tu máquina, y precisamente por eso Tagwerk no está hecho para equipos. Es tu tablero, para tu trabajo.

## Agradecimientos

- Tagwerk utiliza la fuente tipográfica **[JetBrains Mono](https://www.jetbrains.com/lp/mono/)** de JetBrains (licencia SIL Open Font License).
- Este proyecto es un fork de [Lewis-P-T/kanban-board](https://github.com/Lewis-P-T/kanban-board) — ¡muchas gracias por esta excelente base!

## ¿Por qué Tagwerk?

La mayoría de las herramientas Kanban quieren tus datos. Los sincronizan, analizan, alojan y monetizan. Tagwerk toma la postura contraria: no hay nada que interceptar ni nada que filtrar, porque todo se ejecuta y se guarda localmente en tu navegador. Privado por diseño, no por política.

Si trabajas solo — como desarrollador, escritor, investigador o planificador — no necesitas una plataforma de colaboración. Necesitas un tablero rápido y bonito que respete tu privacidad. Eso es Tagwerk.

## Características

- **Varios tableros** — crea, renombra y borra tableros; organiza por proyecto o mantén un tablero de archivo
- **Tarjetas ricas** — título, descripción en Markdown con vista previa en vivo, fecha de vencimiento con día de la semana (entrada en formato DD.MM.AAAA, o mediante el calendario integrado con semana que empieza el domingo, domingos en rojo y días laborables en negrita), etiquetas y un campo «Afecta a» con autocompletado de entradas existentes (valores propios siempre permitidos). El editor Markdown continúa automáticamente casillas de verificación y viñetas al pulsar Enter (una línea de lista vacía termina la lista), y las capturas de pantalla se pueden pegar vía Ctrl+V como imágenes incrustadas — escaladas automáticamente a max 800px, almacenadas localmente en localStorage e incluidas en la exportación JSON. Un campo de búsqueda en la barra de herramientas permite encontrar otra tarjeta por ID o título e insertarla como deep link (`[Título](index.html?detail-id=c42)`). El botón 📅 inserta un marcador de fecha (`---- DD.MM.AAAA HH:MM ----...`) con el cursor en la siguiente línea
- **Prioridades con código de colores** — cada tarjeta lleva una prioridad alta / media / baja, mostrada como franja de color dentro de la tarjeta en el borde izquierdo (verde para baja, ámbar para media, roja para alta) — siempre visible, independientemente del estado de la fecha. Recorre una columna con la vista y ve al instante qué merece tu atención primero — y retoma exactamente donde lo dejaste semanas después
- **Historial trazable por tarjeta** — cada tarjeta guarda su propio registro de cambios: qué cambió, cuándo y de qué a qué — ediciones de título, cambios de prioridad, movimientos de fecha, actualizaciones de etiquetas y transiciones de columna («Movida: Planning → Done»). El registro vive en la vista de detalle de la tarjeta, lo más reciente primero, con límite de las últimas 30 entradas
- **Selección múltiple** — marca las casillas de varias tarjetas a la vez y envía todo el lote a otro tablero con «Mover a tablero» (p. ej. tu archivo o un tablero de proyecto dedicado). Identificadores nuevos a la llegada evitan colisiones; el drag & drop sigue funcionando aunque los filtros oculten tarjetas
- **Conexiones visibles** — las tarjetas enlazadas se unen mediante hilos animados («cuerdas») dibujados sobre el tablero; al pasar el cursor sobre una tarjeta sus cuerdas brillan mientras las demás se atenúan
- **Flujo de cuatro columnas** — To Do (bandeja sin fecha), Planning (con fecha, agrupado por fecha), On Hold (carril de aparcamiento con fecha) y Done
- **Agrupación por fecha** — las tarjetas en Planning y On Hold se agrupan bajo encabezados de fecha. Los encabezados de grupo Planning muestran `conteo/límite` y se vuelven rojos cuando se supera el límite WIP del grupo; el grupo de hoy es naranja en ambas columnas
- **Límite WIP por grupo para Planning** — configurable en la vista de estadísticas; se aplica a cada grupo de fecha en la columna Planning
- **Reglas de fecha inteligentes** — las tarjetas To Do siempre están sin fecha; introducir una fecha en una tarjeta To Do la mueve automáticamente a Planning. Mover una tarjeta a On Hold requiere una fecha (si no, el movimiento se rechaza). Soltar una tarjeta sin fecha en Planning le asigna la fecha del grupo de colocación, o la fecha de hoy como fallback. Mover a To Do borra la fecha
- **Promoción automática de tarjetas inactivas** — al cargar el tablero, las tarjetas To Do con fecha pasan a Planning y toda tarjeta con fecha vencida migra a Planning con la fecha restablecida a hoy (registrado en el historial)
- **Filtrado y búsqueda potentes** — filtra por etiqueta, afecta a, prioridad y fecha (vencida, vence hoy, próximos 7 días, sin fecha, más la casilla «hoy o anterior»); cualquier filtro de fecha activo oculta también la columna Done. Búsqueda instantánea sobre títulos y descripciones con coincidencias resaltadas. Las tarjetas vencidas reciben un borde rojo grueso, las que vencen hoy uno naranja
- **Enlaces bidireccionales** — enlaza tarjetas entre sí; ambos extremos se mantienen sincronizados automáticamente
- **Deshacer / rehacer** — Ctrl+Z / Ctrl+Y (o Ctrl+Shift+Z), por sesión y por tablero
- **Límites WIP** — configurables por columna y por grupo de fecha en Planning, con avisos visuales al superarlos
- **Vista de estadísticas** — totales, vencidas, vencen hoy, porcentaje de finalización, desglose por prioridad, gráfico de barras de tarjetas por columna y configuración de límites WIP. Dos subvistas: **Resumen** (predeterminada) y **Objetos** (mapa interactiva: tarjetas rectangulares con `[ID] – Título`, `#etiquetas` y `@afecta`, conexiones como líneas, arrastra para reposicionar, clic abre la tarjeta. Campo de filtro y modo de color (Duración / Etiqueta / Afecta) arriba)
- **Atajos de teclado en todas partes** — / para buscar, n nueva tarea, s estadísticas, ? ayuda, Ctrl+S exportar
- **Enlaces profundos** — comparte un fragmento de URL como index.html?detail-id=c42 para abrir directamente una tarjeta concreta
- **Drag & drop** — arrastre fluido de tarjetas entre y dentro de columnas, con indicador de colocación; los botones de flecha son una alternativa táctil
- **Ordenación de columnas por fecha** — las tarjetas con fecha van arriba en cada columna, la más antigua primero; las sin fecha siguen en su orden manual y las que comparten fecha mantienen su orden de arrastre manual
- **Tema claro y oscuro** — sigue automáticamente la preferencia de tu sistema y se cambia en cualquier momento con el botón de la barra de herramientas (elección guardada); las tarjetas en On Hold y Done están atenuadas para pasar a segundo plano — grises en modo claro, más oscuras en modo oscuro
- **Diseño anguloso** — deliberadamente sin esquinas redondeadas: columnas, tarjetas, campos y botones, todos de bordes rectos

## Exportación e importación

- **Ctrl+S** o el botón Exportar respalda todos los tableros a la vez en un único archivo JSON con marca de tiempo — exportaciones consecutivas nunca se sobrescriben
- La importación acepta tanto un paquete completo como una exportación clásica de un solo tablero; las importaciones siempre llegan como tableros nuevos, así nunca se sobrescribe nada existente y una única entrada corrupta jamás hunde el resto de la copia de seguridad
- El historial de cambios de cada tarjeta viaja con cada tarjeta exportada y movida — tu pista de auditoría sobrevive al viaje
- Un enlace profundo lleva en todo momento a las tarjetas archivadas — oculto no significa perdido

## 8 idiomas

Alemán, inglés, francés, italiano, polaco, español, neerlandés y checo — detectados automáticamente desde tu navegador, cambiables en cualquier momento, guardados localmente. Incluso las abreviaturas de los días siguen el idioma activo.

## Privacidad por diseño

- Sin servidor, sin telemetría, sin analítica — Tagwerk no envía nada a ninguna parte
- Solo almacenamiento local — tus tableros viven en el localStorage de tu navegador, en tu dispositivo
- Importaciones validadas — los datos importados se depuran y comprueban contra un esquema, no se confía en ellos a ciegas
- Cero dependencias — cuatro archivos, HTML/CSS/JS puro; puedes leer cada línea

## Primeros pasos

Sin instalación. Sin registro. Sin proceso de compilación.

- Descarga o clona este repositorio
- Abre `index.html` en un navegador moderno
- Crea tu primera tarjeta

Eso es todo. Tus datos están en tu dispositivo — y en ningún otro sitio.

### Pila tecnológica

| Capa | Tecnología |
| --- | --- |
| Estructura | HTML semántico con modales `<dialog>` |
| Lógica | JavaScript puro (ES6+) |
| Estilos | CSS escrito a mano, propiedades personalizadas, `prefers-color-scheme` |
| Almacenamiento | localStorage (por tablero, más metadatos de tableros) |
| Dependencias | Ninguna |

Funciona sin conexión, desde una carpeta local o alojado en cualquier servidor de archivos estáticos (p. ej. GitHub Pages).

## No es para equipos — y está orgulloso de ello

Tagwerk es deliberadamente de usuario único. Sin avatares, sin menciones, sin feeds de actividad, sin notificaciones peleando por tu atención. Si necesitas colaborar, usa una herramienta de equipo con tu equipo. Cuando eres solo tú y tu trabajo, Tagwerk te da concentración — sin regalar tus datos.

> Distribuido con JetBrains Mono, © The JetBrains Mono Project Authors, SIL Open Font License 1.1 — ver `fonts/OFL.txt`

Simple, local y solo tuyo. Prueba Tagwerk hoy.
