# TP9 — Time Series Smoothing & Multidimensional Scaling (SMACOF)

## Course References
- [Chapter 3 — Visualizing Quantitative Associations, Time series, and Trends](./Chapter%203%20-%20Visualizing%20Quantitative%20Associations%2C%20Time%20series%2C%20and%20Trends.pdf) *(Section 3.3.1 Smoothing)*
- [Chapter 6 — Visualizing Multidimensional Data](./Chapter%206%20-%20Visualizing%20Multidimensional%20Data.pdf) *(Sections 6.2.4 MDS, 6.2.4.1 SMACOF & 6.2.5 Manifold Learning)*

## Objectives & Concepts Covered
This final practical work combines two major analytical modules:
- **Time Series Smoothing (Chapter 3 §3.3.1)**: Comparing five smoothing estimators on the Boston Marathon dataset (`1897–2016`):
  1. **One-Sided (Causal) Moving Average** ($\hat{y}_t = \frac{1}{k}\sum_{j=t-k+1}^{t} y_j$, showing window lag),
  2. **Centered (Two-Sided) Moving Average** ($\hat{y}_t = \frac{1}{k}\sum_{j=t-m}^{t+m} y_j$),
  3. **Gaussian Kernel Smoothing** (bell-shaped normalized weights),
  4. **Double Exponential Smoothing (Holt)** (level $l_t$ and additive trend $r_t$ with $\alpha = 0.4, \beta = 0.3$),
  5. **LOWESS** (locally weighted linear regression with tricube weights and robustness iterations).
- **SMACOF Metric MDS on Geodesic Distances (Chapter 6 §6.2.4.1 & §6.2.5)**: Minimizing raw stress $\sigma_r(Y) = \sum_{i<j}(d(Y_i, Y_j) - \delta_{ij})^2$ iteratively using the Guttman transform $Y^{(t+1)} = V^+ B(Y^{(t)}) Y^{(t)}$ (with unit weights $V^+ = \frac{1}{m}(I - \frac{1}{m}\mathbf{1}\mathbf{1}^T)$) to unfold the 72 rotated 2D views of **COIL-20 Object 3** from their geodesic distance matrix.

---

## Exercises & Visualizations

### 1. Boston Marathon Winning Times — Five Smoothing Methods (`index1.js`)
- **Entry point**: [`index1.html`](./index1.html) | **Script**: [`index1.js`](./index1.js) | **Dataset**: [`Boston_marathon_winning_times_since_1897_768_87.csv`](./Boston_marathon_winning_times_since_1897_768_87.csv)
- Implements all 5 smoothing algorithms from scratch (`lowess`, `centeredMovingAverage`, `oneSidedMovingAverage`, `gaussianKernelSmoothing`, `doubleExponentialSmoothing`) using local offline D3 (`./lib/d3.v7.min.js`) and overlays all smoothed curves over the raw race times.

![Boston Marathon Time Series Smoothing](./screenshots/01-marathon-time-series-smoothing.png)

---

### 2. COIL-20 Object 3 Manifold Unfolding via SMACOF (`index2.js`)
- **Entry point**: [`index2.html`](./index2.html) (plus [`?graphe=marathon`](./index2.html?graphe=marathon) view using `science.stats.loess()`) | **Script**: [`index2.js`](./index2.js) | **Dataset**: [`coil20_geodesic.csv`](./coil20_geodesic.csv) & [`coil-20-proc/`](./coil-20-proc/coil-20-proc/)
- Reads the $72 \times 72$ symmetric geodesic distance matrix (`obj3_angle0` to `obj3_angle355` in $5^\circ$ steps), runs multi-start SMACOF Guttman transforms selecting the lowest-stress 2D embedding, connects consecutive rotation views with a closed Catmull-Rom loop (`Start (0°)` to `End (355°)`), encodes angle with a continuous rainbow scale, and reveals the actual COIL-20 object image preview on hover/focus.

![COIL-20 SMACOF MDS Projection](./screenshots/02-coil20-smacof-mds.png)
![Integrated Marathon Smoothing View](./screenshots/03-marathon-smoothing-integrated.png)

---

## How to Run
Because [`index1.html`](./index1.html) and [`index2.html`](./index2.html) load local libraries (`./lib/d3.v7.min.js` and `./lib/science.v1.js`), serve the folder via a local HTTP server:
```bash
python -m http.server 8000
```
Open `http://localhost:8000/index1.html` or `http://localhost:8000/index2.html` (and `http://localhost:8000/index2.html?graphe=marathon`).
