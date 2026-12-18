# TP6 — Scatterplot Matrices & Nested Treemaps

## Course References
- [Chapter 2 — Visualizing Amounts, Distributions, and Proportions](./Chapter%202%20-%20Visualizing%20Amounts%2C%20Distributions%2C%20and%20Proportions.pdf) *(Section 2.3.2.1 Treemaps)*
- [Chapter 6 — Visualizing Multidimensional Data](./Chapter%206%20-%20Visualizing%20Multidimensional%20Data.pdf) *(Section 6.1.1 Scatter Plot Matrices)*

## Objectives & Concepts Covered
This practical work covers two complementary techniques for multidimensional and hierarchical data:
- **Scatterplot Matrix (Chapter 6 §6.1.1 & Chapter 3 §3.1.3)**: Visualizing all pairwise feature relationships across a $4 \times 4$ grid colored by species, with univariate histograms along the diagonal (*Figure 6.3*) and clean outer-edge axes.
- **Recursive 3-Level Treemap (Chapter 2 §2.3.2.1)**: Representing nested proportions (`Year → Roast → Country`) by transforming a multi-level `d3.group()` map recursively into a `d3.hierarchy()`, applying `d3.treemap()`, and drawing nested rectangles recursively with distinct per-level color scales and hover inspection.

---

## Exercises & Visualizations

### 1. Palmer Penguins Scatterplot Matrix (`index.js`)
- **Entry point**: [`index.html`](./index.html) | **Script**: [`index.js`](./index.js) | **Dataset**: [`penguins.csv`](./penguins.csv) (344 penguins across 3 species)
- Plots all pairwise combinations of `bill_length_mm`, `bill_depth_mm`, `flipper_length_mm`, and `body_mass_g` colored by species (`Adelie`, `Chinstrap`, `Gentoo`), displays feature histograms on the diagonal, uses outer axes to eliminate overlapping ticks, and shows interactive point tooltips.

![Palmer Penguins Scatterplot Matrix](./screenshots/01-penguins-scatterplot-matrix.png)

---

### 2. Coffee Reviews 3-Level Treemap (`index2.js`)
- **Entry point**: [`index2.html`](./index2.html) | **Script**: [`index2.js`](./index2.js) | **Dataset**: [`coffee_analysis.csv`](./coffee_analysis.csv) (2,095 coffee reviews)
- Groups reviews across **3 nested levels** (`Year → Roast → Country`) via `d3.group()`, recursively converts the nested `InternMap` into `{ name, children }` with `mapToTree()`, lays out boxes via `d3.treemap()`, and draws every hierarchy depth recursively (`drawNode()`) with dedicated color scales, group headers, country labels, and hierarchical hover tooltips.

![Coffee Reviews 3-Level Treemap](./screenshots/02-coffee-3level-treemap.png)

---

## How to Run
```bash
python -m http.server 8000
```
Open `http://localhost:8000/index.html` (Scatterplot Matrix) or `http://localhost:8000/index2.html` (3-Level Treemap).
