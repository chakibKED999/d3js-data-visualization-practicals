const ASSOMBRIR = 0.8;
const ZONES = [
  {
    nom: "Nord-Est",
    couleur: "#5ecf9f",
    wilayas: ["Annaba", "Béjaïa", "Batna", "Biskra", "Constantine", "El Tarf", "Guelma", "Jijel",
      "Khenchela", "Mila", "Oum el Bouaghi", "Sétif", "Skikda", "Souk Ahras", "Tébessa"]
  },
  {
    nom: "Nord-Ouest et Centre",
    couleur: "#d9b84a",
    wilayas: ["Aïn Defla", "Aïn Témouchent", "Alger", "Blida", "Bordj Bou Arréridj", "Bouira",
      "Boumerdès", "Chlef", "Djelfa", "Laghouat", "M'Sila", "Médéa", "Mascara", "Mostaganem", "Oran",
      "Relizane", "Saïda", "Sidi Bel Abbès", "Tiaret", "Tipaza", "Tissemsilt", "Tizi Ouzou", "Tlemcen"]
  },
  {
    nom: "Sud-Est",
    couleur: "#a6e6cc",
    wilayas: ["El Oued", "Illizi", "Ouargla"]
  },
  {
    nom: "Sud-Ouest",
    couleur: "#bcb9de",
    wilayas: ["Adrar", "Béchar", "El Bayadh", "Ghardaïa", "Naâma", "Tamanghasset", "Tindouf"]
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

    // ---------- 3) Quelle zone pour chaque wilaya ? ----------
    const zoneDe = new Map();
    ZONES.forEach((z) => z.wilayas.forEach((w) => zoneDe.set(w, z)));
    geojsonData.features.forEach((f) => {
      if (!zoneDe.has(f.properties.NAME_1)) console.warn("Wilaya sans zone :", f.properties.NAME_1);
    });

    // ---------- 4) Une forme par zone : topojson.merge fusionne les wilayas (arcs partagés supprimés) ----------
    const geoms = collection.geometries;            // même ordre que les features
    svg.append("g")
      .attr("class", "zones")
      .selectAll("path")
      .data(ZONES)
      .enter()
      .append("path")
      .attr("d", (z) => path(topojson.merge(topojsonData, geoms.filter((g) => zoneDe.get(g.properties.NAME_1) === z))))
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
      .text((d) => {
        const z = zoneDe.get(d.properties.NAME_1);
        return z ? `${d.properties.NAME_1} (${z.nom})` : d.properties.NAME_1;
      });

    // ---------- 6) Divisions des wilayas : bordures de la couleur de leur zone ----------
    const voisins = topojson.neighbors(geoms);      // voisins[i] = indices des wilayas voisines de i
    const paires = [];
    voisins.forEach((liste, i) => liste.forEach((j) => { if (j > i) paires.push([i, j]); }));

    // deux wilayas de la même zone -> couleur de la zone (assombrie) ; zones différentes -> gris
    const couleurBordure = ([i, j]) => {
      const zi = zoneDe.get(geoms[i].properties.NAME_1);
      const zj = zoneDe.get(geoms[j].properties.NAME_1);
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

    // ---------- 8) Légende à droite ----------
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