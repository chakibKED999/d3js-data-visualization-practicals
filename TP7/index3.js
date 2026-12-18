const ASSOMBRIR = 0.8;

// Paramètres de contrôle des portions (valeurs normalisées entre 0 et 1)
const NORD = 1 / 4;
const SUD = 3 / 4;
const SEPARATION_NORD = 2 / 3;
const SEPARATION_EST = 0.65;

const ZONES = [
  {
    nom: "Nord-Est",
    couleur: "#5ecf9f",
    regle: (fx, fy) => fy < NORD && fx >= SEPARATION_NORD
  },
  {
    nom: "Nord-Ouest et Centre",
    couleur: "#d9b84a",
    regle: (fx, fy) => fy < NORD && fx < SEPARATION_NORD
  },
  {
    nom: "Sud-Est",
    couleur: "#a6e6cc",
    regle: (fx, fy) => fy >= NORD && fy < SUD && fx >= SEPARATION_EST
  },
  {
    nom: "Sud-Ouest",
    couleur: "#bcb9de",
    regle: (fx, fy) => fy >= NORD && !(fy < SUD && fx >= SEPARATION_EST)
  }
];

const main = (container) => {
  const width = 900;          // largeur de la carte
  const height = 900;         // hauteur de la carte
  const largeurLegende = 260; // place à droite pour la légende

  // container peut être un sélecteur ("#container"), un élément DOM ou une sélection D3
  const root = container.node ? container : d3.select(container);
  const svg = root.append("svg")
    .attr("width", width + largeurLegende)
    .attr("height", height)
    .attr("viewBox", [-10, -10, width + largeurLegende + 20, height + 20]);

  d3.json("algeria.json").then((topojsonData) => {
    // ---------- 1) TopoJSON -> GeoJSON ----------
    const collection = topojsonData.objects.countries
      ? topojsonData.objects.countries
      : Object.values(topojsonData.objects)[0];
    const geojsonData = topojson.feature(topojsonData, collection);
    console.log(geojsonData);

    // ---------- 2) Projection Mercator (on lui donne width et height) ----------
    const projection = d3.geoMercator().fitSize([width, height], geojsonData);
    const path = d3.geoPath().projection(projection);
    const [[x0, y0], [x1, y1]] = path.bounds(geojsonData);

    // ---------- 3) Attribution des zones par règles (fx, fy) ----------
    const zoneDe = new Map();

    geojsonData.features.forEach((feature, i) => {
      const [cx, cy] = path.centroid(feature);
      const fx = (cx - x0) / (x1 - x0);
      const fy = (cy - y0) / (y1 - y0);

      const zone = ZONES.find((z) => z.regle(fx, fy));
      zoneDe.set(i, zone);
    });

    // ---------- 4) Une forme par zone : topojson.merge fusionne les wilayas ----------
    const geoms = collection.geometries;
    ZONES.forEach((z) => {
      const geomsZone = geoms.filter((g, i) => zoneDe.get(i) === z);
      z.geometrie = topojson.merge(topojsonData, geomsZone);
      z.nb = geomsZone.length;
    });

    svg.append("g")
      .attr("class", "zones")
      .selectAll("path")
      .data(ZONES)
      .enter()
      .append("path")
      .attr("d", (z) => path(z.geometrie))
      .style("fill", (z) => z.couleur)
      .style("stroke", "none");

    // ---------- 5) Les wilayas : transparentes, juste pour afficher le nom au survol ----------
    svg.append("g")
      .attr("class", "wilayas")
      .selectAll("path")
      .data(geojsonData.features)
      .enter()
      .append("path")
      .attr("class", "states")
      .attr("d", path)
      .style("fill", "transparent")
      .style("stroke", "none")
      .append("title")
      .text((d, i) => {
        const z = zoneDe.get(i);
        return z ? `${d.properties.NAME_1} (${z.nom})` : d.properties.NAME_1;
      });

    // ---------- 6) Divisions des wilayas : bordures de la couleur de leur zone ----------
    const voisins = topojson.neighbors(geoms);
    const paires = [];
    voisins.forEach((liste, i) => liste.forEach((j) => { if (j > i) paires.push([i, j]); }));

    // deux wilayas de la même zone -> couleur de la zone (assombrie) ; zones différentes -> gris
    const couleurBordure = ([i, j]) => {
      const zi = zoneDe.get(i);
      const zj = zoneDe.get(j);
      return zi && zi === zj ? d3.color(zi.couleur).darker(ASSOMBRIR).toString() : "#555";
    };

    svg.append("g")
      .attr("class", "interior-borders")
      .style("pointer-events", "none")
      .selectAll("path")
      .data(paires)
      .enter()
      .append("path")
      .attr("d", ([i, j]) =>
        path(topojson.mesh(topojsonData, collection,
          (a, b) => (a === geoms[i] && b === geoms[j]) || (a === geoms[j] && b === geoms[i])
        ))
      )
      .style("fill", "none")
      .style("stroke", couleurBordure)
      .style("stroke-width", 1.4)
      .style("stroke-linecap", "round")
      .style("stroke-linejoin", "round");

    // ---------- 7) Grand contour extérieur en noir (arcs non partagés : a === b) ----------
    svg.append("path")
      .attr("class", "outer-border")
      .datum(topojson.mesh(topojsonData, collection, (a, b) => a === b))
      .attr("d", path)
      .style("fill", "none")
      .style("stroke", "black")
      .style("stroke-width", 2.5)
      .style("stroke-linejoin", "round")
      .style("pointer-events", "none");

    // ---------- 8) Légende à droite (affichage exact) ----------
    const legende = svg.append("g")
      .attr("class", "legend")
      .attr("transform", `translate(${width + 20}, ${height * 0.3})`);

    const lignes = legende.selectAll("g")
      .data(ZONES)
      .enter()
      .append("g")
      .attr("transform", (d, i) => `translate(0, ${i * 28})`);

    lignes.append("rect")
      .attr("width", 18)
      .attr("height", 18)
      .style("fill", (z) => z.couleur)
      .style("stroke", "#555")
      .style("stroke-width", 0.5);

    lignes.append("text")
      .attr("x", 28)
      .attr("y", 14)
      .style("font-family", "sans-serif")
      .style("font-size", "14px")
      .text((z) => z.nom);
  });
};