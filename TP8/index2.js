// Dimensions et marges du graphique
const margin = { top: 45, right: 60, bottom: 60, left: 70 };
const width = 1000 - margin.left - margin.right;
const height = 600 - margin.top - margin.bottom;

// Sélection du conteneur (#chart s'il existe, sinon body)
const container = d3.select("#chart").empty()
  ? d3.select("body")
  : d3.select("#chart");

const svg = container
  .append("svg")
  .attr("width", width + margin.left + margin.right)
  .attr("height", height + margin.top + margin.bottom)
  .append("g")
  .attr("transform", `translate(${margin.left},${margin.top})`);

// Zone de découpage (clipPath) pour que les bandes CI ne dépassent pas des axes
svg
  .append("defs")
  .append("clipPath")
  .attr("id", "plot-clip")
  .append("rect")
  .attr("width", width)
  .attr("height", height);

// Approximation de Cornish-Fisher pour le quantile t de Student
function tCritical(z, df) {
  const g1 = (Math.pow(z, 3) + z) / 4;
  const g2 = (5 * Math.pow(z, 5) + 16 * Math.pow(z, 3) + 3 * z) / 96;
  const g3 = (3 * Math.pow(z, 7) + 19 * Math.pow(z, 5) + 17 * Math.pow(z, 3) - 15 * z) / 384;
  const g4 =
    (79 * Math.pow(z, 9) +
      776 * Math.pow(z, 7) +
      1482 * Math.pow(z, 5) -
      1920 * Math.pow(z, 3) -
      945 * z) /
    92160;
  return z + g1 / df + g2 / Math.pow(df, 2) + g3 / Math.pow(df, 3) + g4 / Math.pow(df, 4);
}

// Chargement des données CSV
d3.csv("Boston_marathon_winning_times_since_1897_768_87.csv").then((rawData) => {
  // Conversion en valeurs numériques et tri chronologique
  const data = rawData
    .map((d) => ({
      time: +d.time,
      value: +d.value,
    }))
    .filter((d) => !isNaN(d.time) && !isNaN(d.value))
    .sort((a, b) => a.time - b.time);

  const n = data.length;
  const df = n - 2;

  // --- 1. Calcul de la régression linéaire (moindres carrés) ---
  const meanX = d3.mean(data, (d) => d.time);
  const meanY = d3.mean(data, (d) => d.value);

  let sxx = 0;
  let sxy = 0;
  data.forEach((d) => {
    const dx = d.time - meanX;
    const dy = d.value - meanY;
    sxx += dx * dx;
    sxy += dx * dy;
  });

  const slope = sxy / sxx;
  const intercept = meanY - slope * meanX;

  // Erreur standard des résidus (s_e)
  const sse = d3.sum(data, (d) => {
    const yHat = intercept + slope * d.time;
    return Math.pow(d.value - yHat, 2);
  });
  const seResidual = Math.sqrt(sse / df);

  // Niveaux de confiance (du plus large au plus étroit pour le rendu)
  const confidenceLevels = [
    { label: "99% CI", z: 2.575829303549, color: "#d4cde6" },
    { label: "95% CI", z: 1.95996398454, color: "#a898cf" },
    { label: "80% CI", z: 1.281551565545, color: "#7c65b8" },
  ];

  // Calcul de la droite prédite et des bornes pour chaque année
  const regressionData = data.map((d) => {
    const xVal = d.time;
    const yHat = intercept + slope * xVal;
    const seFit = seResidual * Math.sqrt(1 / n + Math.pow(xVal - meanX, 2) / sxx);

    const point = { time: xVal, yHat };
    confidenceLevels.forEach((ci) => {
      const marginErr = tCritical(ci.z, df) * seFit;
      point[ci.label] = {
        lower: yHat - marginErr,
        upper: yHat + marginErr,
      };
    });
    return point;
  });

  // --- 2. Échelles ---
  const x = d3
    .scaleLinear()
    .domain(d3.extent(data, (d) => d.time))
    .range([0, width]);

  const y = d3
    .scaleLinear()
    .domain(d3.extent(data, (d) => d.value))
    .range([height, 0]);

  // --- 3. Bandes d'intervalles de confiance ---
  const plotArea = svg.append("g").attr("clip-path", "url(#plot-clip)");

  confidenceLevels.forEach((ci) => {
    const area = d3
      .area()
      .x((d) => x(d.time))
      .y0((d) => y(d[ci.label].lower))
      .y1((d) => y(d[ci.label].upper));

    plotArea
      .append("path")
      .datum(regressionData)
      .attr("fill", ci.color)
      .attr("fill-opacity", 0.85)
      .attr("d", area);
  });

  // --- 4. Nuage de points (Scatterplot) ---
  svg
    .append("g")
    .selectAll("circle")
    .data(data)
    .enter()
    .append("circle")
    .attr("cx", (d) => x(d.time))
    .attr("cy", (d) => y(d.value))
    .attr("r", 3)
    .attr("fill", "#499b91");

  // --- 5. Droite de régression linéaire ---
  const line = d3
    .line()
    .x((d) => x(d.time))
    .y((d) => y(d.yHat));

  plotArea
    .append("path")
    .datum(regressionData)
    .attr("fill", "none")
    .attr("stroke", "#e67e22")
    .attr("stroke-width", 2)
    .attr("d", line);

  // --- 6. Axes ---
  svg
    .append("g")
    .attr("transform", `translate(0,${height})`)
    .call(d3.axisBottom(x).tickFormat(d3.format("d")))
    .attr("font-size", 12);

  svg.append("g").call(d3.axisLeft(y)).attr("font-size", 12);

  svg
    .append("text")
    .attr("x", width / 2)
    .attr("y", height + 44)
    .attr("text-anchor", "middle")
    .attr("font-family", "Times New Roman, serif")
    .attr("font-size", 18)
    .text("Year");

  svg
    .append("text")
    .attr("transform", "rotate(-90)")
    .attr("x", -height / 2)
    .attr("y", -48)
    .attr("text-anchor", "middle")
    .attr("font-family", "Times New Roman, serif")
    .attr("font-size", 18)
    .text("Winning Time (min)");

  svg
    .append("text")
    .attr("x", width / 2)
    .attr("y", -16)
    .attr("text-anchor", "middle")
    .attr("font-family", "Times New Roman, serif")
    .attr("font-size", 20)
    .attr("font-weight", "bold")
    .text("Boston Marathon Winning Times: Linear Fit & Graded Confidence Bands");

  // --- 7. Légende (en haut à droite, ordre 80% -> 95% -> 99%) ---
  const legendItems = [...confidenceLevels].reverse();
  const legend = svg
    .append("g")
    .attr("transform", `translate(${width - 130}, 10)`);

  legendItems.forEach((ci, i) => {
    const row = legend.append("g").attr("transform", `translate(0, ${i * 22})`);

    row
      .append("line")
      .attr("x1", 0)
      .attr("x2", 22)
      .attr("y1", 0)
      .attr("y2", 0)
      .attr("stroke", ci.color)
      .attr("stroke-width", 3);

    row
      .append("text")
      .attr("x", 32)
      .attr("y", 4)
      .style("font-family", "serif")
      .style("font-size", "13px")
      .style("fill", "#222")
      .text(ci.label);
  });
});