# Data Visualization — Practical Works (`TP1` – `TP9`)

A complete collection of **9 practical works (TPs)** built with **D3.js (v7)** covering the full Data Visualization curriculum: visual aesthetics and scales, amounts, distributions, proportions, quantitative associations, PCA, geospatial TopoJSON mapping, statistical uncertainty, time-series smoothing, and manifold learning (SMACOF MDS).

Each `TPx/` directory is self-contained with its HTML entry points, JavaScript implementations, CSV/TopoJSON datasets, rendered screenshots, reference course PDF chapter(s), and a dedicated `README.md`.

---

## Practical Works Overview

| TP | Topic | Key Techniques & D3 Concepts | Datasets | Course Reference(s) |
| :--- | :--- | :--- | :--- | :--- |
| [**TP1**](./TP1/README.md) | Visual Aesthetics, Scales & Amounts | CSS color grid, sorted horizontal bars, right-aligned bar chart + axis, dot plot (`scalePoint`, `scaleLinear`) | `named_colors_css.csv`, `us-cities.csv` | Chapter 1 |
| [**TP2**](./TP2/README.md) | Amounts & Stacked Bar Charts | Ordered categories, `d3.group()`, `d3.stack()`, in-bar value labels, horizontal mean-age bars | `titanic-data.csv` | Chapter 2 |
| [**TP3**](./TP3/README.md) | Distributions (KDE) | Gaussian Kernel Density Estimation (`bandwidth = 2.0`), scaled overlapping area/line densities (`d3.curveBasis`) | `titanic-data.csv` | Chapter 2 |
| [**TP4**](./TP4/README.md) | Bubble Charts & Proportions | Multi-scale bubble chart (`scaleSqrt`), interactive pie chart (`d3.pie`, `d3.arc`, tooltips) | `abalone.csv`, `coffee_analysis.csv` | Chapter 2, Chapter 3 |
| [**TP5**](./TP5/README.md) | Correlograms & PCA | Pearson correlation matrices (tiles & sized circles), Jacobi & `numeric.js` PCA, loadings biplot & fragment projections | `glass.csv` | Chapter 3 |
| [**TP6**](./TP6/README.md) | Scatterplot Matrices & Treemaps | 4×4 scatterplot matrix with diagonal histograms, recursive 3-level treemap (`Year → Roast → Country`) | `penguins.csv`, `coffee_analysis.csv` | Chapter 2, Chapter 6 |
| [**TP7**](./TP7/README.md) | Geospatial Data (TopoJSON) | `d3.geoMercator`, `topojson.feature()`, `neighbors()`, `mesh()` borders, `merge()` regional zones | `algeria.json` | Chapter 4 |
| [**TP8**](./TP8/README.md) | Visualizing Uncertainty | Student's $t$ graded CI error bars (80%, 95%, 99%), linear regression & graded confidence bands | `iris.csv`, `Boston_marathon_...csv` | Chapter 5 |
| [**TP9**](./TP9/README.md) | Time Series Smoothing & SMACOF MDS | Moving averages, Gaussian kernel, Holt double exponential, LOWESS, SMACOF Guttman transform on geodesic distances | `Boston_marathon_...csv`, `coil20_geodesic.csv`, `coil-20-proc/` | Chapter 3, Chapter 6 |

---

## Course Chapters Included
Each TP folder includes the corresponding chapter PDF(s) as reference material:
1. **Chapter 1** — *Introduction to Data Visualization* (→ `TP1`)
2. **Chapter 2** — *Visualizing Amounts, Distributions, and Proportions* (→ `TP2`, `TP3`, `TP4`, `TP6`)
3. **Chapter 3** — *Visualizing Quantitative Associations, Time series, and Trends* (→ `TP4`, `TP5`, `TP9`)
4. **Chapter 4** — *Visualizing Geospatial Data* (→ `TP7`)
5. **Chapter 5** — *Visualizing Uncertainty* (→ `TP8`)
6. **Chapter 6** — *Visualizing Multidimensional Data* (→ `TP6`, `TP9`)

---

## Running Locally
Because D3 loads CSV/JSON datasets asynchronously (`d3.csv`, `d3.json`), open any TP via a local HTTP server rather than `file://`:

```bash
# From the repository root (or inside any TPx folder)
python -m http.server 8000
```

Then navigate to `http://localhost:8000/TP1/index.html` (or any TP HTML entry point listed in each folder's `README.md`), or use the **Live Server** extension in VS Code.
