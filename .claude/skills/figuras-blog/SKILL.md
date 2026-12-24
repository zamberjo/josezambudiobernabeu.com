---
name: figuras-blog
description: Escribe los gráficos y diagramas de los posts de este blog (bloques `chart` y `mermaid`). Úsala al redactar o revisar un post con cifras que comparar, un proceso, un flujo o una arquitectura, o cuando se pida un gráfico, un diagrama o una figura para el blog.
---

# Figuras del blog

Una figura es un bloque de código dentro del cuerpo del post. La web lo dibuja al construirse
(`packages/adapters/src/html/figures.ts`) con los colores del sitio. No añadas estilos propios.

## Elegir

| Lo que cuentas                                     | Figura                          |
| -------------------------------------------------- | ------------------------------- |
| Cuánto mide cada cosa, o un antes y después        | `chart`                         |
| Por dónde pasa algo, quién llama a quién           | `mermaid` con `flowchart`       |
| Mensajes entre dos o tres partes, en orden         | `mermaid` con `sequenceDiagram` |
| Estados y cómo se cambia de uno a otro             | `mermaid` con `stateDiagram-v2` |
| Una sola cifra                                     | Una frase                       |
| Varias medidas de cada cosa, o cifras que se citan | Una tabla                       |

Si el párrafo de al lado ya lo explica, sobra la figura. Cada figura cuenta una idea.

## Gráfico

```chart
Serializar 89 kB
json: 2,16 ms
* orjson: 0,165 ms

Consulta con 1.006 canales
Sin caché: 4,33 ms
* Con caché: 1,16 ms
caption: Medianas de 200 pasadas, en la misma escala.
```

- Cada barra es `nombre: número unidad`. La primera línea de un grupo, sin dos puntos, es su título.
- Una línea en blanco separa los grupos.
- `*` marca la barra que defiende el texto y deja las demás en gris. Una por grupo como mucho.
- Todo el gráfico comparte escala y unidad. Con otra unidad, otro gráfico.
- Escribe los millares sin separador: `1006`, no `1.006`. En los títulos da igual.
- Usa solo cifras medidas y di en el pie cómo se midieron. Si falta una, pregunta; no la estimes.

## Diagrama

```mermaid
flowchart LR
  A["<b>Registro</b><br/>Alguien lo modifica"] --> B["<b>bus.bus</b><br/>orjson.dumps, una vez"]
  B --> C["<b>Conexión 1</b><br/>loads y dumps"]
  B --> D["<b>Conexión 100</b><br/>loads y dumps"]
  style B fill:#201e1d,color:#f3f2f2
  caption: El aviso se guarda una vez y se lee una vez por conexión.
```

- Cada caja lleva el nombre en negrita y debajo una aclaración de dos a cuatro palabras.
- Rellena de oscuro una caja como mucho, la que explica el texto, con ese `style`.
- `LR` para un recorrido de hasta cuatro pasos y `TD` para lo demás. En el móvil se desplaza de lado,
  así que cuanto más estrecho, mejor.
- Con más de siete cajas, agrúpalas por fase con `subgraph` o parte el diagrama en dos.
- Deja un espacio a cada lado de la flecha: `A --> B`.
- Pon texto en una flecha solo si sin él no se entiende: `A -->|si falla| B`.

## Escribirlo en el post

- En el editor del backoffice, los botones **Gráfico** y **Diagrama** insertan un ejemplo que se edita
  tal cual.
- En HTML va en `<pre><code class="language-chart">` o `language-mermaid`, con `<`, `>` y `&`
  escapados: `A --&gt; B`, `&lt;b&gt;`.
- El post tiene un cuerpo por idioma. Traduce también la figura, y en inglés usa el punto decimal.
- El pie es la línea `caption:`. Añade lo que no se ve en la figura.
- `pnpm preview:content` enseña los borradores. Un bloque mal escrito detiene la construcción y el
  error dice qué línea es.
