"use strict";

const GEODESIC_CSV = "./coil20_geodesic.csv";
const IMAGE_DIR = "./coil-20-proc/coil-20-proc";
const MAX_ITER = 500;
const EPSILON = 1e-6;

// 1. Lecture de la matrice. Les étiquettes identifient à la fois l'objet et l'angle.
async function readGeodesicMatrix() {
  const rows = await d3.csv(GEODESIC_CSV);
  const [idColumn, ...labels] = rows.columns;
  const byLabel = new Map(rows.map(row => [row[idColumn], row]));
  if (!labels.length || labels.length !== rows.length || byLabel.size !== rows.length) {
    throw new Error("Le CSV doit contenir une matrice carrée avec des identifiants distincts.");
  }
  const views = labels.map(label => {
    const match = /^obj(\d+)_angle(\d+)$/.exec(label);
    if (!match || !byLabel.has(label)) throw new Error("Étiquette de vue incorrecte : " + label);
    const object = Number(match[1]), angle = Number(match[2]);
    return { label, object, angle, image: `${IMAGE_DIR}/obj${object}__${angle / 5}.png` };
  }).sort((a, b) => a.angle - b.angle);

  // Appliquer le même ordre aux lignes et aux colonnes avant la projection.
  const distances = views.map(a => views.map(b => {
    const cell = byLabel.get(a.label)[b.label];
    const distance = Number(cell);
    if (!cell?.trim() || !Number.isFinite(distance) || distance < 0) {
      throw new Error(`Distance invalide pour ${a.label} et ${b.label}.`);
    }
    return distance;
  }));
  for (let i = 0; i < views.length; i++) {
    if (distances[i][i] !== 0) throw new Error("La diagonale doit être nulle.");
    for (let j = 0; j < i; j++) {
      if (Math.abs(distances[i][j] - distances[j][i]) > 1e-6) {
        throw new Error("La matrice des distances doit être symétrique.");
      }
    }
  }
  return { views, distances };
}

// 2. SMACOF métrique en dimension 2 (chapitre 6, poids w_ij = 1).
/**
 * Compute Euclidean distance between two d-dimensional points.
 */
function euclideanDistance(a, b) {
  let sum = 0;
  for (let k = 0; k < a.length; k++) {
    const diff = a[k] - b[k];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

/**
 * Compute raw Stress sigma_r(Y) with unit weights w_ij = 1.
 */
function computeRawStress(Y, delta) {
  const m = Y.length;
  let stress = 0;
  for (let i = 0; i < m; i++) {
    for (let j = i + 1; j < m; j++) {
      const d = euclideanDistance(Y[i], Y[j]);
      const diff = d - delta[i][j];
      stress += diff * diff;
    }
  }
  return stress;
}

/**
 * Center a configuration matrix Y (m x d) at the origin by subtracting
 * the column-wise mean from each coordinate.
 */
function centerConfiguration(Y) {
  const m = Y.length;
  const d = Y[0].length;
  const means = new Array(d).fill(0);

  for (let i = 0; i < m; i++) {
    for (let k = 0; k < d; k++) {
      means[k] += Y[i][k];
    }
  }
  for (let k = 0; k < d; k++) {
    means[k] /= m;
  }

  return Y.map((row) => row.map((val, k) => val - means[k]));
}

/**
 * Deterministic PRNG (Mulberry32) for reproducible SMACOF multi-starts.
 */
function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Single SMACOF run from a seeded random initialization.
 */
function runSmacofOnce(delta, d, maxIter, eps, seed) {
  const m = delta.length;
  const rand = createRng(seed);

  // 1. Initialization: random points centered around the mean
  let Y = Array.from({ length: m }, () =>
    Array.from({ length: d }, () => rand() * 2 - 1)
  );
  Y = centerConfiguration(Y);

  // 2. Initial Stress evaluation
  let prevStress = computeRawStress(Y, delta);

  for (let t = 0; t < maxIter; t++) {
    // 3. Build B(Y^(t))
    const B = Array.from({ length: m }, () => new Array(m).fill(0));
    for (let i = 0; i < m; i++) {
      let rowSum = 0;
      for (let j = 0; j < m; j++) {
        if (i === j) continue;
        const dist = euclideanDistance(Y[i], Y[j]);
        if (dist > 1e-12) {
          B[i][j] = -delta[i][j] / dist;
          rowSum += B[i][j];
        }
      }
      B[i][i] = -rowSum;
    }

    // Compute B(Y^(t)) * Y^(t)
    const BY = Array.from({ length: m }, () => new Array(d).fill(0));
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < m; j++) {
        const bij = B[i][j];
        if (bij === 0) continue;
        for (let k = 0; k < d; k++) {
          BY[i][k] += bij * Y[j][k];
        }
      }
    }

    // V^+ = (1 / m) * (I - (1 / m) * 1 * 1^T), i.e. center BY and divide by m
    const centeredBY = centerConfiguration(BY);
    const nextY = centeredBY.map((row) => row.map((val) => val / m));

    // 4. Stress evaluation
    const nextStress = computeRawStress(nextY, delta);
    Y = nextY;

    // 6. Convergence check
    if (prevStress - nextStress < eps) {
      return { Y, stress: nextStress };
    }
    prevStress = nextStress;
  }

  return { Y, stress: prevStress };
}

/**
 * SMACOF (Scaling by MAjorization of a COmplex Function) algorithm
 * with unit weights w_ij = 1, multi-start best-stress selection,
 * and Guttman transform Y^(t+1) = V^+ B(Y^(t)) Y^(t).
 */
function smacof(delta, d = 2, maxIter = 500, eps = 1e-6, restarts = 12) {
  let best = null;
  for (let r = 0; r < restarts; r++) {
    const res = runSmacofOnce(delta, d, maxIter, eps, 42 + r * 997);
    if (!best || res.stress < best.stress) {
      best = res;
    }
  }
  return best.Y;
}

// 3. Projection : un point par vue et une couleur par angle de rotation.
async function drawCoil(container) {
  const { views, distances } = await readGeodesicMatrix();
  const coordinates = smacof(distances, 2, MAX_ITER, EPSILON);
  const data = views.map((view, i) => ({ ...view, x: coordinates[i][0], y: coordinates[i][1] }));
  const W = 980, H = 560;
  const M = { top: 35, right: 45, bottom: 40, left: 50 };
  const iw = W - M.left - M.right, ih = H - M.top - M.bottom;
  const x = d3.scaleLinear().domain(d3.extent(data, d => d.x)).nice().range([0, iw]);
  const y = d3.scaleLinear().domain(d3.extent(data, d => d.y)).nice().range([ih, 0]);
  const color = angle => d3.interpolateRainbow(angle / 360);

  const svg = container.append("svg").attr("viewBox", `0 0 ${W} ${H}`)
    .attr("aria-labelledby", "coil-title");
  svg.append("title").attr("id", "coil-title")
    .text("COIL-20 — projection des 72 vues de l’objet 3 par SMACOF");
  const g = svg.append("g").attr("transform", `translate(${M.left},${M.top})`);
  g.append("g").attr("transform", `translate(0,${ih})`).call(d3.axisBottom(x));
  g.append("g").call(d3.axisLeft(y));

  // Le dernier segment représente le retour de 355° à la vue initiale de 0°.
  const trajectory = d3.line().x(d => x(d.x)).y(d => y(d.y)).curve(d3.curveCatmullRomClosed);
  g.append("path").datum(data).attr("class", "trajectory").attr("d", trajectory)
    .attr("fill", "none").attr("stroke", "#858585").attr("stroke-width", 1.15);

  const dots = g.selectAll(".view").data(data).join("circle").attr("class", "view")
    .attr("cx", d => x(d.x)).attr("cy", d => y(d.y)).attr("r", 4.1)
    .attr("fill", d => color(d.angle)).attr("stroke", "#3a3a3a").attr("stroke-width", 0.6)
    .attr("tabindex", 0).attr("aria-label", d => `Objet ${d.object}, vue à ${d.angle} degrés`);
  attachImagePreview(dots);

  const endpoints = [
    { d: data[0], text: "Start (0°)", dy: -13, dash: "3,2.5" },
    { d: data[data.length - 1], text: "End (355°)", dy: 21, dash: null }
  ];
  const marks = g.selectAll(".annotation").data(endpoints).join("g")
    .attr("class", "annotation").attr("transform", e => `translate(${x(e.d.x)},${y(e.d.y)})`);
  marks.append("circle").attr("r", 9).attr("fill", "none").attr("stroke", "#111")
    .attr("stroke-width", 1.6).attr("stroke-dasharray", e => e.dash);
  marks.append("text").attr("y", e => e.dy)
    .attr("text-anchor", "middle").attr("font-size", 12).attr("font-weight", "bold")
    .text(e => e.text);

  const gradient = svg.append("defs").append("linearGradient").attr("id", "angle-colors");
  gradient.selectAll("stop").data(d3.range(0, 361, 5)).join("stop")
    .attr("offset", a => a / 360).attr("stop-color", color);
  const legend = g.append("g").attr("transform", `translate(${iw - 178},-18)`)
    .attr("font-family", "Arial, sans-serif").attr("font-size", 10);
  legend.append("rect").attr("width", 156).attr("height", 7).attr("fill", "url(#angle-colors)");
  legend.append("text").attr("y", 20).text("0°");
  legend.append("text").attr("x", 156).attr("y", 20).attr("text-anchor", "end").text("360°");
}

function attachImagePreview(dots) {
  const preview = document.getElementById("preview");
  const img = preview.querySelector("img"), caption = preview.querySelector("figcaption");
  function show(event, d) {
    const bounds = event.currentTarget.getBoundingClientRect();
    img.src = d.image;
    img.alt = `Vue de l’objet ${d.object} à ${d.angle}°`;
    caption.textContent = `Objet ${d.object} · ${d.angle}°`;
    preview.hidden = false;
    preview.style.left = Math.max(4, Math.min(bounds.right + 10, innerWidth - preview.offsetWidth - 4)) + "px";
    preview.style.top = Math.max(4, Math.min(bounds.top + 8, innerHeight - preview.offsetHeight - 4)) + "px";
  }
  const hide = () => { preview.hidden = true; };
  dots.on("pointerenter focus click", show).on("pointerleave blur", hide)
    .on("keydown", e => { if (e.key === "Escape") hide(); });
}

// Deuxième graphique du TP : les cinq lissages de la série de Boston.
const CSV_FILE = "./Boston_marathon_winning_times_since_1897_768_87.csv";
const WINDOW_SIZE = 5;       // Nombre impair d'éditions pour les fenêtres centrées
const ALPHA = 0.4;           // Lissage du niveau
const BETA = 0.3;            // Lissage de la tendance
const DOT_COLOR = "#499b98";

// 1. Moyenne mobile : même calcul, deux positions pour la fenêtre de 5 éditions.
function movingAverage(values, size, centered) {
  const offset = centered ? (size - 1) / 2 : size - 1;
  return values.map((_, i) => {
    const start = i - offset;
    const end = start + size;
    if (start < 0 || end > values.length) return null;
    return d3.mean(values.slice(start, end));
  });
}

// 2. Noyau gaussien : la fenêtre centrée couvre environ ±3 écarts-types.
function gaussianSmoothing(values, size) {
  const half = (size - 1) / 2;
  const sigma = (size - 1) / 6;
  const weights = d3.range(-half, half + 1).map(j => Math.exp(-0.5 * (j / sigma) ** 2));
  const totalWeight = d3.sum(weights);

  return values.map((_, i) => {
    if (i < half || i + half >= values.length) return null;
    return d3.sum(weights, (w, j) => w * values[i - half + j]) / totalWeight;
  });
}

// 3. Lissage exponentiel double de Holt (tendance additive).
// Comme dans le cours, on trace niveau[t] + tendance[t] à l'année t.
function doubleExponentialSmoothing(values, alpha, beta) {
  let level = values[0];
  let trend = values[1] - values[0];
  return values.map((value, i) => {
    if (i > 0) {
      const previous = level;
      level = alpha * value + (1 - alpha) * (previous + trend);
      trend = beta * (level - previous) + (1 - beta) * trend;
    }
    return level + trend;
  });
}

const drawMarathon = (container) => {
  return d3.csv(CSV_FILE, d => {
    if (!d.time?.trim() || !d.value?.trim()) return null;
    const time = Number(d.time), value = Number(d.value);
    return Number.isFinite(time) && Number.isFinite(value) ? { time, value } : null;
  }).then(data => {
    data.sort((a, b) => a.time - b.time);
    if (data.length < WINDOW_SIZE) throw new Error("Le CSV doit contenir au moins cinq observations numériques dans time et value.");
    const values = data.map(d => d.value);

    const fitLowess = science.stats.loess();
    const trend = fitLowess(data.map(d => d.time), values);

    // Ordre des courbes et de la légende sur la photo.
    const curves = [
      { label: "LOWESS", color: "#c92026", width: 2.8, values: trend },
      { label: "Centered Moving Average", color: "#3248ae", width: 2, values: movingAverage(values, WINDOW_SIZE, true) },
      { label: "One-Sided Moving Average", color: "#2b752b", width: 2, values: movingAverage(values, WINDOW_SIZE, false) },
      { label: "Gaussian Kernel Smoothing", color: "#673263", width: 2, values: gaussianSmoothing(values, WINDOW_SIZE) },
      { label: "Double Exponential Smoothing", color: "#df9635", width: 2, values: doubleExponentialSmoothing(values, ALPHA, BETA) }
    ];

    // Dimensions et échelles. Les domaines vont du minimum au maximum du CSV.
    const W = 1000, H = 525;
    const M = { top: 54, right: 76, bottom: 58, left: 50 };
    const iw = W - M.left - M.right;
    const ih = H - M.top - M.bottom;
    const x = d3.scaleLinear().domain(d3.extent(data, d => d.time)).range([0, iw]);
    const y = d3.scaleLinear().domain(d3.extent(values)).range([ih, 0]);

    container.selectAll("svg").remove();
    const svg = container.append("svg")
      .attr("viewBox", `0 0 ${W} ${H}`)
      .attr("width", "100%")
      .attr("preserveAspectRatio", "xMinYMin meet")
      .attr("role", "img")
      .attr("aria-labelledby", "chart-title chart-desc")
      .style("display", "block");
    svg.append("title").attr("id", "chart-title").text("Temps de victoire au marathon de Boston");
    svg.append("desc").attr("id", "chart-desc")
      .text("Années en abscisse et temps en minutes en ordonnée. Les points turquoise représentent les observations et les cinq courbes leurs lissages.");
    const g = svg.append("g").attr("transform", `translate(${M.left},${M.top})`);

    // Axes : une graduation par décennie et une graduation toutes les 5 minutes.
    const [firstYear, lastYear] = x.domain();
    const [minTime, maxTime] = y.domain();
    const decades = d3.range(Math.ceil(firstYear / 10) * 10, lastYear + 1, 10);
    const minutes = d3.range(Math.ceil(minTime / 5) * 5, Math.floor(maxTime / 5) * 5 + 1, 5);
    g.append("g").attr("transform", `translate(0,${ih})`)
      .call(d3.axisBottom(x).tickValues(decades).tickFormat(d3.format("d")));
    g.append("g").call(d3.axisLeft(y).tickValues(minutes));

    // Les temps observés sont des points indépendants.
    g.selectAll("circle").data(data).join("circle")
      .attr("cx", d => x(d.time)).attr("cy", d => y(d.value))
      .attr("r", 3).attr("fill", DOT_COLOR).attr("opacity", 0.85)
      .append("title").text(d => `${d.time} · ${d.value.toFixed(2)} min`);

    // Les moyennes mobiles et le noyau s'arrêtent aux fenêtres complètes.
    const line = d3.line()
      .defined(value => value !== null)
      .x((_, i) => x(data[i].time))
      .y(value => y(value));

    g.selectAll(".curve").data(curves).join("path")
      .attr("class", "curve").attr("fill", "none")
      .attr("stroke", c => c.color).attr("stroke-width", c => c.width)
      .attr("d", c => line(c.values));

    // Légende dans le coin supérieur droit du graphique.
    const legend = g.append("g")
      .attr("transform", `translate(${iw * 0.75},-34)`)
      .attr("font-family", "Times New Roman, serif").attr("font-size", 12);
    const item = legend.selectAll("g").data(curves).join("g")
      .attr("transform", (_, i) => `translate(0,${i * 20})`);
    item.append("line").attr("x2", 20)
      .attr("stroke", c => c.color).attr("stroke-width", 3);
    item.append("text").attr("x", 30).attr("dy", "0.35em").text(c => c.label);
  });
};

async function main() {
  const status = document.getElementById("status");
  try {
    const container = d3.select("#container");
    const marathon = new URLSearchParams(location.search).get("graphe") === "marathon";
    if (marathon) {
      document.title = "Marathon de Boston · Lissages";
      d3.select("#other-chart").attr("href", location.pathname).text("Voir la projection COIL-20");
      await drawMarathon(container);
    } else {
      await drawCoil(container);
    }
    status.textContent = "";
  } catch (error) {
    status.textContent = location.protocol === "file:"
      ? "Ouvrez ce dossier avec Live Server pour que le navigateur puisse lire les fichiers CSV."
      : `Impossible de tracer le graphique. ${error.message}`;
  }
}

main();
