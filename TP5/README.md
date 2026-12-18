# TP5 — Quantitative Associations: Correlograms & Principal Component Analysis (PCA)

## Course Reference
- [Chapter 3 — Visualizing Quantitative Associations, Time series, and Trends](./Chapter%203%20-%20Visualizing%20Quantitative%20Associations%2C%20Time%20series%2C%20and%20Trends.pdf) *(Sections 3.1.4 Correlograms & 3.1.5 PCA)*

## Objectives & Concepts Covered
This practical work implements multivariate quantitative analysis on the **Forensic Glass dataset** (`glass.csv`, 214 samples across 9 quantitative chemical/optical attributes and 6 glass types):
- **Pearson Correlation & Correlograms (§3.1.4)**: Computing $r = \frac{\operatorname{Cov}(X,Y)}{\sigma_X \sigma_Y}$ across all pairs ($21$ pairs for the 7 mineral oxides; $36$ pairs for all 9 features), visualized first with diverging color tiles (*Figure 3.6*) and then with circle area scaled to $|r|$ (*Figure 3.7*) so weak correlations fade visually.
- **Principal Component Analysis — PCA (§3.1.5)**:
  1. Standardization ($z = (x - \mu) / \sigma$),
  2. Covariance/Correlation matrix computation,
  3. Eigenvalue/eigenvector decomposition (both hand-written Jacobi rotations and `numeric.js`),
  4. Visualizing component loadings as arrow vectors (*Figure 3.9*) and projecting samples onto $(PC_1, PC_2)$ space (*Figure 3.10*).

---

## Exercises & Visualizations

### Part A — Correlograms

| Visualization | Entry Point | Script | Description |
| :--- | :--- | :--- | :--- |
| **Tile Correlogram (7 Oxides)** | [`index.html`](./index.html) | [`index.js`](./index.js) | Upper-triangular 21-pair tile matrix (`Mg, Ca, Fe, K, Na, Al, Ba`) using CARTO Earth diverging scale (`[-0.5, 0.5]`), matching *Figure 3.6*. |
| **Circle Correlogram (7 Oxides)** | [`index2.html`](./index2.html) | [`index2.js`](./index2.js) | Enhances the tile correlogram by encoding correlation magnitude $\|r\|$ into circle radius (`scaleSqrt`), matching *Figure 3.7*. |
| **Circle Correlogram (9 Features)** | [`index11.html`](./index11.html) | [`index11.js`](./index11.js) | Full 36-pair correlogram across all 9 numeric variables (`RI, Na, Mg, Al, Si, K, Ca, Ba, Fe`) with interactive hover tooltips. |

![7-Oxide Tile Correlogram](./screenshots/01-glass-correlogram-tiles-7.png)
![7-Oxide Circle Correlogram](./screenshots/02-glass-correlogram-circles-7.png)
![9-Feature Circle Correlogram](./screenshots/03-glass-correlogram-circles-9.png)

---

### Part B — Principal Component Analysis (PCA)

| Visualization | Entry Point | Script | Description |
| :--- | :--- | :--- | :--- |
| **Geometric PCA Intuition** | [`index5.html`](./index5.html) | [`index5.js`](./index5.js) | Illustrates variance maximization and orthogonal axes ($PC_1, PC_2$) on standardized glass features (`Al` vs. `Ca`), inspired by *Figure 3.8*. |
| **PCA Loadings (7 Oxides)** | [`index3.html`](./index3.html) | [`index3.js`](./index3.js) | Arrow vectors showing how each oxide contributes to $PC_1$ and $PC_2$ via Jacobi eigendecomposition, matching *Figure 3.9*. |
| **PCA Loadings (9 Features)** | [`index33.html`](./index33.html) | [`index33.js`](./index33.js) | Full 9-variable loading biplot arrows (`RI` through `Fe`) with automatic label overlap offset. |
| **PCA Projection by Fragment Type** | [`index4.html`](./index4.html) | [`index4.js`](./index4.js) | Projects the 214 glass fragments onto $(PC_1, PC_2)$ using distinct symbols and colors for `headlamp`, `tableware`, `container`, and `window`, matching *Figure 3.10*. |
| **PCA Projection (9 Features, Jacobi)** | [`index22.html`](./index22.html) | [`index22.js`](./index22.js) | Projects all 9 standardized variables across all 6 glass `Type` classes using a pure-JS Jacobi solver. |
| **PCA Projection (9 Features, `numeric.js`)** | [`index222.html`](./index222.html) | [`index222.js`](./index222.js) | Equivalent 9-feature PCA projection computed via `numeric.eig()` (`numeric.js`). |

![PCA Geometric Concept](./screenshots/04-pca-geometric-concept.png)
![PCA Loadings 7 Oxides](./screenshots/05-glass-pca-loadings-7.png)
![PCA Loadings 9 Features](./screenshots/06-glass-pca-loadings-9.png)
![PCA Fragment Types Projection](./screenshots/07-glass-pca-fragments.png)
![PCA 9 Features Jacobi Projection](./screenshots/08-glass-pca-jacobi-9.png)
![PCA 9 Features numeric.js Projection](./screenshots/09-glass-pca-numeric-9.png)

---

## How to Run
```bash
python -m http.server 8000
```
Open any of the HTML files above (e.g., `http://localhost:8000/index2.html` or `http://localhost:8000/index4.html`).
