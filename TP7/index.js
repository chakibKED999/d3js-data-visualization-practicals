const main = (container) => {
  const width = 900;
  const height = 900;

  // container peut être un sélecteur ("#container"), un élément DOM ou une sélection D3
  const root = container.node ? container : d3.select(container);
  const svg = root.append("svg")
    .attr("width", width)
    .attr("height", height)
    .attr("viewBox", [-10, -10, width + 20, height + 20]); // petite marge pour ne pas couper le trait noir

  d3.json("algeria.json").then((topojsonData) => {
    // ---------- 1) TopoJSON -> GeoJSON ----------
    // "collection" = l'objet TopoJSON qui contient les wilayas (objects.countries)
    const collection = topojsonData.objects.countries
      ? topojsonData.objects.countries
      : Object.values(topojsonData.objects)[0];

    const geojsonData = topojson.feature(topojsonData, collection);
    console.log(geojsonData);

    // ---------- 2) Projection Mercator (on lui donne width et height) ----------
    const projection = d3.geoMercator().fitSize([width, height], geojsonData);
    const path = d3.geoPath().projection(projection);

    // ---------- 3) Les wilayas : intérieur blanc ----------
    const wilayas = geojsonData.features;
    svg.append("g")
      .attr("class", "wilayas")
      .selectAll("path")
      .data(wilayas)
      .enter()
      .append("path")
      .attr("class", "states")
      .attr("d", path)
      .style("fill", "white")
      .style("stroke", "none")
      .append("title")                       // nom de la wilaya au survol de la souris
      .text((d) => d.properties.NAME_1);

    // ---------- 4) Bordures intérieures : une couleur par paire de wilayas voisines ----------
    const geoms = collection.geometries;            // même ordre que wilayas
    const voisins = topojson.neighbors(geoms);      // voisins[i] = indices des wilayas voisines de i

    const paires = [];
    voisins.forEach((liste, i) => liste.forEach((j) => { if (j > i) paires.push([i, j]); }));

    const couleurArc = (k) => d3.hsl((k * 137.508) % 360, 0.9, 0.45).toString(); // 137.508° = angle d'or

    svg.append("g")
      .attr("class", "interior-borders")
      .selectAll("path")
      .data(paires)
      .enter()
      .append("path")
      .attr("d", ([i, j]) =>
        path(topojson.mesh(topojsonData, collection,
          // le filtre reçoit les deux géométries qui partagent l'arc
          (a, b) => (a === geoms[i] && b === geoms[j]) || (a === geoms[j] && b === geoms[i])
        ))
      )
      .style("fill", "none")
      .style("stroke", (d, k) => couleurArc(k))
      .style("stroke-width", 2)
      .style("stroke-linecap", "round")
      .style("stroke-linejoin", "round");

    // ---------- 5) Grand contour extérieur en noir (arcs non partagés : a === b) ----------
    svg.append("path")
      .attr("class", "outer-border")
      .datum(topojson.mesh(topojsonData, collection, (a, b) => a === b))
      .attr("d", path)
      .style("fill", "none")
      .style("stroke", "black")
      .style("stroke-width", 2.5)
      .style("stroke-linejoin", "round");
  });
};