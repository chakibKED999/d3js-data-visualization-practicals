const container = d3.select("#container");
const variables = [
  { key: "bill_length_mm", label: "Bill length (mm)" },
  { key: "bill_depth_mm", label: "Bill depth (mm)" },
  { key: "flipper_length_mm", label: "Flipper length (mm)" },
  { key: "body_mass_g", label: "Body mass (g)" },
];
const cellSize = 155;
const cellGap = 14;
const margin = { top: 82, right: 28, bottom: 118, left: 96 };
const speciesColors = ["#2878b5", "#e07a2d", "#3a9d68"];

function numericValue(row, key) {
  const value = row[key];
  return value == null || value.trim() === "" ? Number.NaN : Number(value);
}

function renderScatterplotMatrix(data) {
  const species = Array.from(new Set(data.map((row) => row.species).filter(Boolean))).sort();
  if (species.length !== 3) {
    throw new Error(`Expected 3 penguin species, found ${species.length}.`);
  }

  const missingVariables = variables
    .map((variable) => variable.key)
    .filter((key) => !data.columns.includes(key));
  if (missingVariables.length) {
    throw new Error(`Missing columns in penguins.csv: ${missingVariables.join(", ")}`);
  }

  const gridSpan = variables.length * cellSize + (variables.length - 1) * cellGap;
  const width = margin.left + gridSpan + margin.right;
  const height = margin.top + gridSpan + margin.bottom;
  const xScales = new Map();
  const yScales = new Map();

  variables.forEach((variable) => {
    const values = data
      .map((row) => numericValue(row, variable.key))
      .filter(Number.isFinite);
    if (!values.length) {
      throw new Error(`No numeric values found for ${variable.key}.`);
    }

    const domain = d3.extent(values);
    const padding = (domain[1] - domain[0]) * 0.06 || 1;
    const scale = d3
      .scaleLinear()
      .domain([domain[0] - padding, domain[1] + padding])
      .nice()
      .range([0, cellSize]);
    xScales.set(variable.key, scale);
    yScales.set(
      variable.key,
      d3
        .scaleLinear()
        .domain(scale.domain())
        .range([cellSize, 0]),
    );
  });

  container.selectAll("*").remove();

  const tooltip = container
    .append("div")
    .attr("class", "tooltip")
    .attr("role", "status")
    .attr("aria-live", "polite")
    .style("position", "absolute")
    .style("pointer-events", "none")
    .style("background", "rgba(30, 30, 30, 0.9)")
    .style("color", "#fff")
    .style("padding", "6px 10px")
    .style("border-radius", "4px")
    .style("font-size", "12px")
    .style("opacity", 0);

  const svg = container
    .append("svg")
    .attr("width", width)
    .attr("height", height)
    .attr("viewBox", `0 0 ${width} ${height}`)
    .style("background", "#ffffff")
    .style("font-family", "sans-serif")
    .attr("role", "img")
    .attr(
      "aria-label",
      "Scatterplot matrix of penguin measurements colored by species",
    );

  svg
    .append("text")
    .attr("x", width / 2)
    .attr("y", 28)
    .attr("text-anchor", "middle")
    .attr("font-size", "18px")
    .attr("font-weight", "bold")
    .attr("fill", "#222")
    .text("Palmer Penguins Scatterplot Matrix");

  const color = d3.scaleOrdinal(species, speciesColors);
  const matrix = svg
    .append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);

  const step = cellSize + cellGap;

  variables.forEach((variable, index) => {
    matrix
      .append("text")
      .attr("class", "matrix-label")
      .attr("x", index * step + cellSize / 2)
      .attr("y", -18)
      .attr("text-anchor", "middle")
      .attr("font-size", "13px")
      .attr("font-weight", "bold")
      .attr("fill", "#333")
      .text(variable.label);

    matrix
      .append("text")
      .attr("class", "matrix-label")
      .attr(
        "transform",
        `translate(-62,${index * step + cellSize / 2}) rotate(-90)`,
      )
      .attr("text-anchor", "middle")
      .attr("font-size", "13px")
      .attr("font-weight", "bold")
      .attr("fill", "#333")
      .text(variable.label);
  });

  variables.forEach((rowVariable, rowIndex) => {
    variables.forEach((columnVariable, columnIndex) => {
      const cell = matrix
        .append("g")
        .attr("class", "matrix-cell")
        .attr("data-x-variable", columnVariable.key)
        .attr("data-y-variable", rowVariable.key)
        .attr(
          "transform",
          `translate(${columnIndex * step},${rowIndex * step})`,
        );

      cell
        .append("rect")
        .attr("width", cellSize)
        .attr("height", cellSize)
        .attr("fill", "#fbfaf6")
        .attr("stroke", "#d9d6cd");

      const xScale = xScales.get(columnVariable.key);
      const yScale = yScales.get(rowVariable.key);

      // Grille interne discrète pour chaque cellule
      cell
        .append("g")
        .selectAll("line.grid-x")
        .data(xScale.ticks(3))
        .join("line")
        .attr("x1", (d) => xScale(d))
        .attr("x2", (d) => xScale(d))
        .attr("y1", 0)
        .attr("y2", cellSize)
        .attr("stroke", "#eceae2");

      cell
        .append("g")
        .selectAll("line.grid-y")
        .data(yScale.ticks(3))
        .join("line")
        .attr("x1", 0)
        .attr("x2", cellSize)
        .attr("y1", (d) => yScale(d))
        .attr("y2", (d) => yScale(d))
        .attr("stroke", "#eceae2");

      // Axes placés proprement sur les bords externes (ligne du bas et colonne de gauche)
      if (rowIndex === variables.length - 1) {
        cell
          .append("g")
          .attr("transform", `translate(0,${cellSize})`)
          .call(d3.axisBottom(xScale).ticks(3).tickSizeOuter(0))
          .attr("font-size", "10px")
          .attr("color", "#555");
      }

      if (columnIndex === 0) {
        cell
          .append("g")
          .call(d3.axisLeft(yScale).ticks(3).tickSizeOuter(0))
          .attr("font-size", "10px")
          .attr("color", "#555");
      }

      if (rowIndex === columnIndex) {
        // Diagonale : histogramme de la distribution univariée (Figure 6.3 du cours)
        const vals = data
          .map((r) => numericValue(r, columnVariable.key))
          .filter(Number.isFinite);
        const bins = d3.bin().domain(xScale.domain()).thresholds(10)(vals);
        const yHist = d3
          .scaleLinear()
          .domain([0, d3.max(bins, (b) => b.length) || 1])
          .range([cellSize, 8]);

        cell
          .selectAll("rect.hist-bar")
          .data(bins)
          .join("rect")
          .attr("class", "hist-bar")
          .attr("x", (b) => xScale(b.x0) + 1)
          .attr("width", (b) => Math.max(0, xScale(b.x1) - xScale(b.x0) - 2))
          .attr("y", (b) => yHist(b.length))
          .attr("height", (b) => cellSize - yHist(b.length))
          .attr("fill", "#9aa5b1")
          .attr("fill-opacity", 0.75)
          .attr("stroke", "#ffffff")
          .attr("stroke-width", 0.6);
      } else {
        cell
          .selectAll("circle")
          .data(data.filter(
            (row) =>
              row.species &&
              Number.isFinite(numericValue(row, columnVariable.key)) &&
              Number.isFinite(numericValue(row, rowVariable.key)),
          ))
          .join("circle")
          .attr("cx", (row) => xScale(numericValue(row, columnVariable.key)))
          .attr("cy", (row) => yScale(numericValue(row, rowVariable.key)))
          .attr("r", 2.8)
          .attr("fill", (row) => color(row.species))
          .attr("fill-opacity", 0.75)
          .on("mouseenter", (event, row) => {
            tooltip
              .style("opacity", 1)
              .text(
                `${row.species} · ${columnVariable.label}: ${row[columnVariable.key]} · ${rowVariable.label}: ${row[rowVariable.key]}`,
              );
          })
          .on("mousemove", (event) => {
            const bounds = container.node().getBoundingClientRect();
            tooltip
              .style("left", `${event.clientX - bounds.left + 12}px`)
              .style("top", `${event.clientY - bounds.top + 12}px`);
          })
          .on("mouseleave", () => tooltip.style("opacity", 0));
      }
    });
  });

  const legend = svg
    .append("g")
    .attr("class", "species-legend")
    .attr(
      "transform",
      `translate(${margin.left},${margin.top + gridSpan + 48})`,
    );

  legend
    .append("text")
    .attr("class", "legend-title")
    .attr("x", 0)
    .attr("y", 0)
    .text("Species");

  const items = legend
    .selectAll(".legend-item")
    .data(species)
    .join("g")
    .attr("class", "legend-item")
    .attr("transform", (_, index) => `translate(${index * 150},18)`);

  items
    .append("circle")
    .attr("r", 5)
    .attr("fill", (item) => color(item));

  items
    .append("text")
    .attr("x", 10)
    .attr("y", 4)
    .text((item) => item);
}

d3.csv("./penguins.csv")
  .then((data) => {
    if (!data.length || !data.columns) {
      throw new Error("penguins.csv is empty or could not be read.");
    }
    renderScatterplotMatrix(data);
  })
  .catch((error) => {
    console.error("Could not load the penguin scatterplot matrix:", error);
    container
      .append("p")
      .attr("class", "error")
      .text("Could not load penguins.csv. Check the file and reload the page.");
  });