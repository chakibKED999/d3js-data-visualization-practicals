# TP2 — Visualizing Amounts: Horizontal & Stacked Bar Charts

## Course Reference
- [Chapter 2 — Visualizing Amounts, Distributions, and Proportions](./Chapter%202%20-%20Visualizing%20Amounts%2C%20Distributions%2C%20and%20Proportions.pdf)

## Objectives & Concepts Covered
This practical work applies **Section 2.1 (Visualizing Amounts)** from **Chapter 2** to the Titanic passenger dataset (`891` passengers):
- **Ordering Categories**: Preserving natural order for ordered factors (passenger classes `Class 1`, `Class 2`, `Class 3`) rather than arbitrary or alphabetical ordering (`Chapter 2 §2.1.1`).
- **Stacked Bar Charts**: Stacking counts when the combined total is meaningful (male + female counts per passenger class, inspired by *Figure 2.10*), using `d3.group()` and `d3.stack()` with qualitative colors (`d3.schemeSet2`).
- **Direct Value Labels**: Displaying exact subgroup counts directly inside stacked bar segments to improve readability.

---

## Exercises & Visualizations

### 1. Titanic Passengers by Class and Gender — Stacked Bar Chart (`indexTP21.js`)
- **Entry point**: [`index.html`](./index.html) | **Script**: [`indexTP21.js`](./indexTP21.js) | **Dataset**: [`titanic-data.csv`](./titanic-data.csv) (891 rows)
- Groups passengers by `Pclass` and `Gender` via `d3.group()`, sorts classes numerically (`Class 1`, `Class 2`, `Class 3`), computes stacked intervals with `d3.stack().keys(["male", "female"])`, and labels each segment with its exact passenger count (`122`/`94` in Class 1, `108`/`76` in Class 2, `347`/`144` in Class 3).

![Titanic Stacked Bar Chart](./screenshots/01-titanic-stacked-bar.png)

---

### 2. Mean Age of Titanic Passengers by Class (`indexTP2.js`)
- **Entry point**: [`index2.html`](./index2.html) | **Script**: [`indexTP2.js`](./indexTP2.js) | **Dataset**: [`titanic-data.csv`](./titanic-data.csv)
- Filters passengers with valid recorded ages (`Age > 0`), aggregates mean age per class via `d3.rollups(..., d3.mean, ...)`, and renders a sorted horizontal bar chart (`d3.scaleBand` + `d3.scaleLinear`) showing older average age in Class 1 compared to Class 2 and Class 3.

![Titanic Mean Age Horizontal Bar Chart](./screenshots/02-titanic-mean-age-bar.png)

---

## How to Run
```bash
python -m http.server 8000
```
Open `http://localhost:8000/index.html` (stacked bar chart) or `http://localhost:8000/index2.html` (mean age bar chart).
