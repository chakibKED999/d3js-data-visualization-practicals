# TP7 — Visualizing Geospatial Data: Algeria TopoJSON Maps

## Course Reference
- [Chapter 4 — Visualizing Geospatial Data](./Chapter%204%20-%20Visualizing%20Geospatial%20Data.pdf)

## Objectives & Concepts Covered
This practical work applies **Chapter 4** (*Projections, Layers, GeoJSON, and TopoJSON*) to map Algeria's **48 wilayas** (`algeria.json`, stored under `objects.countries`):
- **Map Projections (`Chapter 4 §6.1`)**: Fitting geographic coordinates to screen space via `d3.geoMercator().fitSize(...)` and `d3.geoPath()`.
- **TopoJSON Topology (`Chapter 4 §6.6`)**:
  - Converting TopoJSON arcs into GeoJSON features via `topojson.feature()`.
  - Identifying shared borders between neighboring regions with `topojson.neighbors()` and `topojson.mesh(topojsonData, collection, filter)` (`a !== b` for interior shared arcs, `a === b` for the outer national border).
  - Merging adjacent polygons into macro-regions without duplicating internal arcs via `topojson.merge()`.

---

## Exercises & Visualizations

### 1. Algeria Wilayas & Shared Borders (`index.js`)
- **Entry point**: [`index.html`](./index.html) | **Script**: [`index.js`](./index.js) | **Dataset**: [`algeria.json`](./algeria.json)
- Renders all 48 wilayas in white, computes every pair of adjacent wilayas with `topojson.neighbors()`, strokes each shared interior border in a distinct golden-angle HSL color via `topojson.mesh()`, and outlines Algeria's outer perimeter (`a === b`) in black.

![Algeria Wilayas and Shared Borders](./screenshots/01-algeria-wilayas-borders.png)

---

### 2. Algeria 4 Geographic Zones — Manual Wilaya Grouping (`index2.js`)
- **Entry point**: [`index2.html`](./index2.html) | **Script**: [`index2.js`](./index2.js) | **Dataset**: [`algeria.json`](./algeria.json)
- Groups all 48 wilayas into 4 geographic zones (*Nord-Est*, *Nord-Ouest et Centre*, *Sud-Est*, *Sud-Ouest*), merges each zone cleanly into a single polygon via `topojson.merge()`, colors intra-zone borders in a darker shade of the zone color and inter-zone borders in dark gray, and adds hover tooltips and a legend.

![Algeria Geographic Zones Manual Mapping](./screenshots/02-algeria-zones-manual.png)

---

### 3. Algeria 4 Geographic Zones — Normalized Centroid Rules (`index3.js`)
- **Entry point**: [`index3.html`](./index3.html) | **Script**: [`index3.js`](./index3.js) | **Dataset**: [`algeria.json`](./algeria.json)
- Automates zone assignment without a hardcoded wilaya list by computing each wilaya's projected centroid (`path.centroid()`) normalized over the map bounding box (`fx, fy ∈ [0, 1]`), classifying wilayas via threshold rules (`NORD`, `SUD`, `SEPARATION_NORD`, `SEPARATION_EST`), and merging zones with `topojson.merge()`.

![Algeria Geographic Zones Centroid Rules](./screenshots/03-algeria-zones-centroid.png)

---

## How to Run
```bash
python -m http.server 8000
```
Open `http://localhost:8000/index.html`, `index2.html`, or `index3.html`.
