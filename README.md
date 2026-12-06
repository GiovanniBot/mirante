# Mirante

**A zoomable architecture map for software projects.** Describe your system as boxes and links in one JSON file, and Mirante draws it as a map you can explore like a city: zoomed out you see the big pieces, zoom in and the boxes open to show what lives inside them.

It follows the idea behind the [C4 model](https://c4model.com/): one map, many levels of detail, revealed by zoom (semantic zoom) instead of separate diagrams.

![The demo map, zoomed out](docs/overview.png)

| Zoom in to open a box | Click a box to read about it |
| --- | --- |
| ![Inner boxes revealed by zoom](docs/zoomed-in.png) | ![Details panel](docs/details.png) |

## Features

- **Semantic zoom:** boxes inside boxes appear and fade in as you zoom in, and fold away as you zoom out.
- **Automatic layout:** positions are computed with [ELK](https://eclipse.dev/elk/), so a map file only lists boxes and links.
- **Smooth navigation:** wheel and pinch zoom follow the scroll amount; drag anywhere to pan.
- **Details panel:** click a box to read its description.
- **Your own maps:** "Open map…" loads a JSON file from disk. It never leaves the browser; the last map opened is remembered locally.

## Map file format

```json
{
  "title": "My system",
  "boxes": [
    { "id": "web", "label": "Web app", "description": "What users open in the browser." },
    { "id": "api", "label": "API", "description": "Serves data to the web app." },
    { "id": "auth", "label": "Auth module", "description": "Signs users in.", "parent": "api" }
  ],
  "links": [
    { "from": "web", "to": "api", "label": "calls" }
  ]
}
```

- `parent` puts a box inside another one; it shows up when you zoom into its parent.
- `x`, `y`, `width` and `height` are filled in by the layout, so you can leave them out.
- See [`src/examples/mirante.json`](src/examples/mirante.json) for a full example: Mirante drawing itself.

## Running it

Requires Node.js 22 or later.

```bash
npm install
npm run dev      # start the dev server
npm run build    # type-check and build for production
npm run lint
```

## How it works

| Piece | File | Role |
| --- | --- | --- |
| Map format | `src/map/types.ts` | The JSON shape. It belongs to Mirante, not to the drawing library, so map files survive a library swap. |
| Layout | `src/map/layout.ts` | Runs ELK once per map and stores positions and sizes. |
| Zoom levels | `src/map/zoom.ts` | Turns the current zoom into a depth: how many levels of boxes to show. |
| Converter | `src/map/toFlow.ts` | Turns the visible part of the map into React Flow nodes and edges. |
| Canvas | `src/App.tsx` | The zoomable area, the toolbar and the details panel. |

Built with React, TypeScript, Vite, [React Flow](https://reactflow.dev/) and [elkjs](https://github.com/kieler/elkjs).

## License

[MIT](LICENSE)
