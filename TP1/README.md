# TP1 — Visual Aesthetics, Scales, Bar Charts & Dot Plots

## Course Reference
- [Chapter 1 — Introduction to Data Visualization](./Chapter%201%20-%20Introduction%20to%20Data%20Visualization.pdf)

## Objectives & Concepts Covered
This first practical work introduces **D3.js (v7)** and the core building blocks of data visualization from **Chapter 1**:
- **Visual Aesthetics**: Mapping data variables onto graphical attributes such as position $(x, y)$, color, size, shape, and text labels.
- **Data Types & Scales**: Linking quantitative numerical values and qualitative/categorical values onto visual ranges using `d3.scaleLinear()` and `d3.scalePoint()`.
- **Visualizing Amounts**: Comparing horizontal bar charts (with proper spacing and alignment for long category labels) against dot plots with baseline-independent scales (`Chapter 1 §1.5.1`).

---

## Exercises & Visualizations

### 1. CSS Named Colors Grid (`index.js`)
- **Entry point**: [`index.html`](./index.html) | **Script**: [`index.js`](./index.js) | **Dataset**: [`named_colors_css.csv`](./named_colors_css.csv) (150 CSS colors)
- Renders all 150 named CSS colors in a $15 \times 10$ SVG grid of circles (`r = 12`) labeled with each color's name, demonstrating discrete 2D grid positioning and direct color aesthetic mapping.

![CSS Named Colors Grid](./screenshots/01-css-colors-grid.png)

---

### 2. US Cities by Population — Horizontal Bar Chart v1 (`index2.js`)
- **Entry point**: [`index2.html`](./index2.html) | **Script**: [`index2.js`](./index2.js) | **Dataset**: [`us-cities.csv`](./us-cities.csv) (50 cities)
- Sorts all 50 US cities in descending order of population and displays horizontal bars starting at zero (`d3.scaleLinear()`), avoiding rotated x-axis labels while keeping long city names readable.

![US Cities Horizontal Bar Chart v1](./screenshots/02-us-cities-bar-v1.png)

---

### 3. US Cities by Population — Aligned Horizontal Bar Chart v2 (`index3.js`)
- **Entry point**: [`index3.html`](./index3.html) | **Script**: [`index3.js`](./index3.js) | **Dataset**: [`us-cities.csv`](./us-cities.csv)
- Refines the bar layout by right-aligning city names adjacent to the bar baseline (`barStart = 345`), preventing label-bar overlap on long names (such as *Louisville/Jefferson County metro government (balance)*), and adding a formatted bottom population axis (`d3.axisBottom` with `.2s` SI formatting).

![US Cities Horizontal Bar Chart v2](./screenshots/03-us-cities-bar-v2.png)

---

### 4. Top 15 US Cities — Dot Plot (`index4.js`)
- **Entry point**: [`index4.html`](./index4.html) | **Script**: [`index4.js`](./index4.js) | **Dataset**: [`us-cities.csv`](./us-cities.csv)
- Displays the 15 most populous US cities as a **dot plot** using `d3.scalePoint()` on the vertical axis, `d3.scaleLinear().nice()` on the horizontal axis, and dashed horizontal guide lines to ease visual comparison across rows.

![Top 15 US Cities Dot Plot](./screenshots/04-us-cities-dot-plot.png)

---

## How to Run
Serve the folder over a local HTTP server (required for `d3.csv` requests):
```bash
python -m http.server 8000
```
Then open `http://localhost:8000/index.html` (or `index2.html`, `index3.html`, `index4.html`).
