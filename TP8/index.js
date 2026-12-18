const CSV_FILE = "./iris.csv";
const GROUP = "species";            // colonne catégorielle  → axe y
const ATTRIBUTE = "sepalLength";    // colonne numérique     → axe x (on trace sa moyenne)
const X_LABEL = "Sepal Length (cm)";
const Y_LABEL = "Species";
const X_DOMAIN = [4.5, 7.0];
const X_TICKS = d3.range(4.6, 7.0001, 0.2).map(v => +v.toFixed(1));

// Niveaux de confiance 
const LEVELS = [
  { level: 0.99, label: "99% CI", color: "#dcd5e8", height: 6 },
  { level: 0.95, label: "95% CI", color: "#b7a5d2", height: 8 },
  { level: 0.80, label: "80% CI", color: "#8466ad", height: 10 },
];
const DOT_COLOR = "#e58a2e";

// 1. Loi de Student : t(α/2, n−1)

function logGamma(x) {
  const c = [76.18009172947146, -86.50532032941677, 24.01409824083091,
             -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let y = x, tmp = x + 5.5;
  tmp -= (x + 0.5) * Math.log(tmp);
  let ser = 1.000000000190015;
  for (let j = 0; j < 6; j++) ser += c[j] / ++y;
  return -tmp + Math.log(2.5066282746310005 * ser / x);
}

function betaCF(a, b, x) {
  const MAXIT = 300, EPS = 3e-12, FPMIN = 1e-300;
  const qab = a + b, qap = a + 1, qam = a - 1;
  let c = 1, d = 1 - qab * x / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= MAXIT; m++) {
    const m2 = 2 * m;
    let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d; h *= d * c;
    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}

function incompleteBeta(x, a, b) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b)
                      + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2)
    ? bt * betaCF(a, b, x) / a
    : 1 - bt * betaCF(b, a, 1 - x) / b;
}

function tCDF(t, df) {
  const p = 0.5 * incompleteBeta(df / (df + t * t), df / 2, 0.5);
  return t > 0 ? 1 - p : p;
}

function tQuantile(p, df) {
  let lo = 0, hi = 1000;
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    if (tCDF(mid, df) < p) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

// 2. Statistiques d'un échantillon : moyenne, écart-type, erreur standard, IC

function summarize(values) {
  const n = values.length;
  const mean = d3.mean(values);
  const sd = d3.deviation(values);          // écart-type de l'échantillon (division par n−1)
  const se = sd / Math.sqrt(n);             // erreur standard de la moyenne
  const intervals = LEVELS.map(L => {
    const t = tQuantile(1 - (1 - L.level) / 2, n - 1);
    return { ...L, t, lo: mean - t * se, hi: mean + t * se };
  });
  return { n, mean, sd, se, intervals };
}


const main = (container) => {
  d3.csv(CSV_FILE, d => ({ group: d[GROUP], value: +d[ATTRIBUTE] })).then(data => {

    // une ligne par catégorie (ordre d'apparition dans le CSV : Setosa, Versicolor, Virginica)
    const rows = Array.from(d3.group(data, d => d.group), ([name, items]) =>
      ({ name, ...summarize(items.map(d => d.value)) }));

    console.table(rows.map(r => ({
      [GROUP]: r.name, n: r.n,
      mean: +r.mean.toFixed(4), sd: +r.sd.toFixed(4), se: +r.se.toFixed(4),
      "80%": `[${r.intervals[2].lo.toFixed(3)} ; ${r.intervals[2].hi.toFixed(3)}]`,
      "95%": `[${r.intervals[1].lo.toFixed(3)} ; ${r.intervals[1].hi.toFixed(3)}]`,
      "99%": `[${r.intervals[0].lo.toFixed(3)} ; ${r.intervals[0].hi.toFixed(3)}]`,
    })));

    // --- dimensions et échelles ---
    const W = 1000, H = 540;
    const M = { top: 40, right: 40, bottom: 75, left: 120 };
    const iw = W - M.left - M.right;
    const ih = H - M.top - M.bottom;

    const x = d3.scaleLinear().domain(X_DOMAIN).range([0, iw]);
    const y = d3.scalePoint().domain(rows.map(r => r.name)).range([0, ih]).padding(0.7);

    container.selectAll("svg").remove();
    const svg = container.append("svg")
      .attr("viewBox", `0 0 ${W} ${H}`)
      .attr("width", "100%")
      .style("max-width", W + "px")
      .style("display", "block");

    const g = svg.append("g").attr("transform", `translate(${M.left},${M.top})`);

    // --- axes ---
    g.append("g")
      .attr("transform", `translate(0,${ih})`)
      .call(d3.axisBottom(x).tickValues(X_TICKS).tickFormat(d3.format(".1f")))
      .attr("font-size", 14);

    g.append("g")
      .call(d3.axisLeft(y))
      .attr("font-size", 14);

    // titres des axes
    g.append("text")
      .attr("x", iw / 2).attr("y", ih + 58)
      .attr("text-anchor", "middle")
      .attr("font-family", "Times New Roman, serif")
      .attr("font-size", 22)
      .text(X_LABEL);

    g.append("text")
      .attr("transform", "rotate(-90)")
      .attr("x", -ih / 2).attr("y", -M.left + 28)
      .attr("text-anchor", "middle")
      .attr("font-family", "Times New Roman, serif")
      .attr("font-size", 22)
      .text(Y_LABEL);

    // --- graded error bars : 99 % → 95 % → 80 %, puis le point (la moyenne) ---
    const row = g.selectAll(".row")
      .data(rows)
      .join("g")
      .attr("class", "row")
      .attr("transform", r => `translate(0,${y(r.name)})`);

    row.each(function (r) {
      const gRow = d3.select(this);

      gRow.selectAll("rect")
        .data(r.intervals)
        .join("rect")
        .attr("x", i => x(i.lo))
        .attr("width", i => x(i.hi) - x(i.lo))
        .attr("y", i => -i.height / 2)
        .attr("height", i => i.height)
        .attr("fill", i => i.color);

      gRow.append("circle")
        .attr("cx", x(r.mean))
        .attr("r", 6)
        .attr("fill", DOT_COLOR)
        .append("title")
        .text(`${r.name} : moyenne = ${r.mean.toFixed(3)} (n = ${r.n})`);
    });

    // --- légende (80 % en haut, 99 % en bas) ---
    const legend = g.append("g")
      .attr("transform", `translate(${iw - 105},${-8})`)
      .attr("font-family", "Times New Roman, serif")
      .attr("font-size", 22);

    [...LEVELS].reverse().forEach((L, i) => {
      const item = legend.append("g").attr("transform", `translate(0,${i * 28})`);
      item.append("rect")
        .attr("width", 20).attr("height", 20)
        .attr("fill", L.color);
      item.append("text")
        .attr("x", 30).attr("y", 10)
        .attr("dy", "0.35em")
        .text(L.label);
    });
  });
};

main(d3.select("#container").empty() ? d3.select("body") : d3.select("#container"));