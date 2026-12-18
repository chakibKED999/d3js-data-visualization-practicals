# TP3 — Visualizing Distributions: Kernel Density Estimation (KDE)

## Course Reference
- [Chapter 2 — Visualizing Amounts, Distributions, and Proportions](./Chapter%202%20-%20Visualizing%20Amounts%2C%20Distributions%2C%20and%20Proportions.pdf)

## Objectives & Concepts Covered
This practical work implements **Section 2.2.1.b (Density Plots)** and **Section 2.2.2 (Visualizing Multiple Distributions)** from **Chapter 2**:
- **Kernel Density Estimation (KDE)**: Estimating a smooth probability density curve from sample points $\{x_1, \dots, x_n\}$ using a Gaussian kernel $K(t) = \frac{1}{\sqrt{2\pi}} e^{-t^2/2}$ and bandwidth $h = 2.0$.
- **Scaled Overlapping Densities**: Multiplying density by subgroup count $n$ (`d3.sum` instead of `d3.mean`) so the area under each curve reflects the relative group size (`male` vs. `female` Titanic passengers), matching *Figure 2.22* in Chapter 2 rather than misleading stacked histograms.
- **Smooth Area Rendering**: Using `d3.area()` and `d3.line()` with `d3.curveBasis` over a uniform age grid ($[0, 75]$ in steps of $0.5$ years).

---

## Exercises & Visualizations

### Overlapping KDE Density Plots of Titanic Passenger Ages (`exo1.js`)
- **Entry point**: [`index.html`](./index.html) | **Script**: [`exo1.js`](./exo1.js) | **Dataset**: [`titanic-data.csv`](./titanic-data.csv)
- Computes scaled Gaussian KDE curves (`bandwidth = 2.0`) separately for male and female passengers with recorded ages (`Age > 0`), overlays semi-transparent filled curves with crisp borders, and adds horizontal gridlines and a color legend.

![Titanic Overlapping KDE Density Plots](./screenshots/01-titanic-kde-age-gender.png)

---

## How to Run
```bash
python -m http.server 8000
```
Open `http://localhost:8000/index.html`.
