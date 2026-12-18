
const main = (container) => {

  const margin = { top: 40, right: 120, bottom: 60, left: 70 };
  const width = 960 - margin.left - margin.right;
  const height = 500 - margin.top - margin.bottom;

  const svg = d3.select(container)
    .append("svg")
    .attr("width", width + margin.left + margin.right)
    .attr("height", height + margin.top + margin.bottom)
    .style("background", "#ffffff")
    .style("font-family", "sans-serif")
    .append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);

  d3.csv("./titanic-data.csv").then((data) => {

    // 1. Regroupement par classe puis par genre
    const groupedData = Array.from(
      d3.group(data, d => d.Pclass, d => d.Gender)
    );

    // TRI NUMÉRIQUE DES CLASSES : 1, 2, 3
    groupedData.sort((a, b) => Number(a[0]) - Number(b[0]));

    console.log("1. Grouped Data:");
    console.log(groupedData);

    // 2. Classes dans l'ordre 1, 2, 3
    const classes = Array.from(
      new Set(data.map(d => d.Pclass))
    ).sort((a, b) => Number(a) - Number(b));

    console.log("2. Classes:");
    console.log(classes);

    // 3. Genres
    const genders = ["male", "female"];

    console.log("3. Genders:");
    console.log(genders);

    // 4. Préparation des données pour d3.stack()
    const stackData = groupedData.map(([pclass, genderMap]) => ({
      Pclass: pclass,
      male: genderMap.get("male")
        ? genderMap.get("male").length
        : 0,
      female: genderMap.get("female")
        ? genderMap.get("female").length
        : 0
    }));

    console.log("4. Stack Data:");
    console.log(stackData);

    // 5. Création des séries empilées
    const stackGenerator = d3.stack()
      .keys(genders);

    const stackedSeries = stackGenerator(stackData);

    console.log("5. Stacked Series:");
    console.log(stackedSeries);

    // 6. Échelle X
    const xScale = d3.scaleBand()
      .domain(classes)
      .range([0, width])
      .padding(0.15);

    // 7. Échelle Y
    const maxPassengers = d3.max(
      stackData,
      d => d.male + d.female
    );

    const yScale = d3.scaleLinear()
      .domain([0, maxPassengers])
      .nice()
      .range([height, 0]);

    // 8. Couleurs
    const colorScale = d3.scaleOrdinal(d3.schemeSet2)
      .domain(genders);

    // 9. Barres empilées
    const layers = svg.selectAll("g.layer")
      .data(stackedSeries)
      .join("g")
      .attr("class", "layer")
      .attr("fill", d => colorScale(d.key));

    layers.selectAll("rect")
      .data(d => d)
      .join("rect")
      .attr("x", d => xScale(d.data.Pclass))
      .attr("y", d => yScale(d[1]))
      .attr("height", d => yScale(d[0]) - yScale(d[1]))
      .attr("width", xScale.bandwidth());

    // Étiquettes de valeurs à l'intérieur des segments (Figure 2.10 du cours)
    layers.selectAll("text.bar-value")
      .data(d => d)
      .join("text")
      .attr("class", "bar-value")
      .attr("x", d => xScale(d.data.Pclass) + xScale.bandwidth() / 2)
      .attr("y", d => (yScale(d[0]) + yScale(d[1])) / 2)
      .attr("dy", "0.35em")
      .attr("text-anchor", "middle")
      .attr("fill", "#ffffff")
      .attr("font-size", "13px")
      .attr("font-weight", "bold")
      .text(d => d[1] - d[0]);

    // Titre du graphique
    svg.append("text")
      .attr("x", width / 2)
      .attr("y", -15)
      .attr("text-anchor", "middle")
      .attr("font-size", "17px")
      .attr("font-weight", "bold")
      .text("Titanic Passengers by Class and Gender");

    // 10. Axe X
    svg.append("g")
      .attr("transform", `translate(0,${height})`)
      .call(d3.axisBottom(xScale).tickFormat(c => `Class ${c}`))
      .attr("font-size", "12px");

    svg.append("text")
      .attr("x", width / 2)
      .attr("y", height + 45)
      .attr("text-anchor", "middle")
      .text("Class");

    // 11. Axe Y
    svg.append("g")
      .call(d3.axisLeft(yScale).ticks(10));

    svg.append("text")
      .attr("transform", "rotate(-90)")
      .attr("x", -height / 2)
      .attr("y", -45)
      .attr("text-anchor", "middle")
      .text("Number of passengers");

    // 12. Légende
    const legend = svg.selectAll(".legend")
      .data(genders)
      .join("g")
      .attr("class", "legend")
      .attr("transform",
        (d, i) => `translate(${width + 15},${i * 25})`
      );

    legend.append("rect")
      .attr("width", 16)
      .attr("height", 16)
      .attr("fill", d => colorScale(d));

    legend.append("text")
      .attr("x", 24)
      .attr("y", 13)
      .attr("font-size", "13px")
      .text(d => d);

  }).catch(error => {
    console.error("Erreur de lecture du CSV :", error);
  });
};

const container = document.getElementById("container");
main(container);
