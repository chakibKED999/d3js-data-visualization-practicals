# TP8 — Visualizing Uncertainty: Graded Error Bars & Confidence Bands

## Course Reference
- [Chapter 5 — Visualizing Uncertainty](./Chapter%205%20-%20Visualizing%20Uncertainty.pdf)

## Objectives & Concepts Covered
This practical work implements the statistical uncertainty visualizations from **Chapter 5**:
- **Point Estimate Uncertainty (`Chapter 5 §5.1`)**: Computing sample mean $\bar{x}$, sample standard deviation $s$, standard error $SE = s / \sqrt{n}$, and finite-sample Student's $t$ confidence intervals $\bar{x} \pm t_{\alpha/2, n-1} \cdot SE$ at **80%**, **95%**, and **99%** confidence levels, displayed as **graded error bars** (*Figure 5.4*).
- **Curve Fit Uncertainty (`Chapter 5 §5.2`)**: Fitting an ordinary least-squares regression line $\hat{y} = \beta_0 + \beta_1 x$, computing residual standard error $\sigma = \sqrt{\frac{\sum (y_i - \hat{y}_i)^2}{n - 2}}$ and prediction standard error $SE_{\hat{y}} = \sigma \sqrt{\frac{1}{n} + \frac{(x - \bar{x})^2}{\sum (x_i - \bar{x})^2}}$, and plotting **graded confidence bands** (*Figures 5.9 & 5.11*).

---

## Exercises & Visualizations

### 1. Iris Sepal Length — Horizontal Dot Plot with Graded Error Bars (`index.js`)
- **Entry point**: [`index.html`](./index.html) | **Script**: [`index.js`](./index.js) | **Dataset**: [`iris.csv`](./iris.csv) (150 samples across 3 species)
- Implements exact Student's $t$ CDF and quantile inversion via regularized incomplete beta / continued fractions in pure JavaScript (`tQuantile`), computes 80%, 95%, and 99% confidence intervals for each Iris species (`Setosa`, `Versicolor`, `Virginica`), and draws layered graded horizontal bars centered on each species mean.

![Iris Graded Error Bars](./screenshots/01-iris-graded-error-bars.png)

---

### 2. Boston Marathon Winning Times — Linear Regression & Graded Confidence Bands (`index2.js`)
- **Entry point**: [`index2.html`](./index2.html) | **Script**: [`index2.js`](./index2.js) | **Dataset**: [`Boston_marathon_winning_times_since_1897_768_87.csv`](./Boston_marathon_winning_times_since_1897_768_87.csv) (120 races, 1897–2016)
- Fits a least-squares linear trend line across 120 years of Boston Marathon winning times, computes $t$-critical values via Cornish–Fisher expansion (`tCritical(z, df)`), and overlays 99%, 95%, and 80% confidence bands around the regression line using `d3.area()` clipped cleanly to the plot frame.

![Boston Marathon Regression and Confidence Bands](./screenshots/02-marathon-regression-confidence-bands.png)

---

## How to Run
```bash
python -m http.server 8000
```
Open `http://localhost:8000/index.html` (Iris Graded Error Bars) or `http://localhost:8000/index2.html` (Marathon Confidence Bands).
