# TP4 — Bubble Charts & Proportions (Pie Charts)

## Course References
- [Chapter 2 — Visualizing Amounts, Distributions, and Proportions](./Chapter%202%20-%20Visualizing%20Amounts%2C%20Distributions%2C%20and%20Proportions.pdf) *(Section 2.3.1 Pie Charts)*
- [Chapter 3 — Visualizing Quantitative Associations, Time series, and Trends](./Chapter%203%20-%20Visualizing%20Quantitative%20Associations%2C%20Time%20series%2C%20and%20Trends.pdf) *(Section 3.1.2 Bubble Chart)*

## Objectives & Concepts Covered
This practical work bridges two core visualization families:
- **Multi-Aesthetic Bubble Charts (Chapter 3 §3.1.2)**: Encoding four variables simultaneously — two quantitative axes ($x, y$), one categorical color scale (`Sex`), and one area-proportional quantitative radius scale (`d3.scaleSqrt()` for `Whole_weight` so circle area scales linearly with weight).
- **Part-to-Whole Proportions (Chapter 2 §2.3.1)**: Using `d3.group()`, `d3.pie()`, and `d3.arc()` (`innerRadius` / `outerRadius`) with interactive hover enlargement and exact percentage tooltips.

---

## Exercises & Visualizations

### 1. Abalone Dimensions Bubble Chart (`index.js`)
- **Entry point**: [`index.html`](./index.html) | **Script**: [`index.js`](./index.js) | **Dataset**: [`abalone.csv`](./abalone.csv) (first 100 valid rows plotted out of 4,177)
- Plots shell `Height` vs. `Length`, colors bubbles by `Sex` (`M`, `F`, `I`), sizes bubbles by `Whole_weight` via `d3.scaleSqrt()`, sorts larger bubbles behind smaller ones to prevent occlusion, and shows interactive hover tooltips (`Sex`, `Length`, `Height`, `Whole_weight`, `Rings`) alongside color and circle-size legends.

![Abalone Bubble Chart](./screenshots/01-abalone-bubble-chart.png)

---

### 2. Coffee Reviews by Roast Level — Pie Chart (`index2.js`)
- **Entry point**: [`index2.html`](./index2.html) | **Script**: [`index2.js`](./index2.js) | **Dataset**: [`coffee_analysis.csv`](./coffee_analysis.csv) (2,095 coffee reviews)
- Aggregates review counts per `roast` category (`Medium-Light`, `Medium`, `Light`, `Medium-Dark`, `Unknown`, `Dark`) using `d3.group()`, converts them to percentages, renders slices with `d3.pie()` and `d3.arc()`, and reveals exact percentage values in a floating tooltip when hovering each slice.

![Coffee Roast Proportions Pie Chart](./screenshots/02-coffee-roast-pie-chart.png)

---

## How to Run
```bash
python -m http.server 8000
```
Open `http://localhost:8000/index.html` (Bubble Chart) or `http://localhost:8000/index2.html` (Pie Chart).
