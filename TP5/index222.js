// =====================================================================
//  ACP (Analyse en Composantes Principales) avec la bibliothèque numeric.js
//  -> numeric est cherché dans cet ordre : déjà chargé par le HTML, puis
//     ./numeric-1.2.6.min.js (à côté de index.html), puis le CDN jsdelivr
//  -> les échantillons de verre sont projetés sur PC1 et PC2
// =====================================================================
(() => {


// a) Standardisation : z = (valeur - moyenne) / écart-type (n-1)
const standardize = (X) => {
  const n = X.length;
  const p = X[0].length;
  const means = Array(p).fill(0);
  const stds = Array(p).fill(0);

  for (let j = 0; j < p; j++) {
    for (let i = 0; i < n; i++) means[j] += X[i][j];
    means[j] /= n;
    for (let i = 0; i < n; i++) stds[j] += (X[i][j] - means[j]) ** 2;
    stds[j] = Math.sqrt(stds[j] / (n - 1));
  }
  return X.map((row) => row.map((v, j) => (v - means[j]) / stds[j]));
};

// b) ACP complète avec numeric.js
//    components[k][j] = poids (loading) de la variable j sur PC(k+1)
//    scores[i][k]     = coordonnée de l'échantillon i sur PC(k+1)
const pca = (X) => {
  const n = X.length;
  const Z = standardize(X);                                   // n x p

  // Matrice de covariance (p x p) = Zt . Z / (n - 1)
  // (sur données standardisées, c'est la matrice de corrélation)
  const C = numeric.div(numeric.dot(numeric.transpose(Z), Z), n - 1);

  // Valeurs propres / vecteurs propres : numeric.eig renvoie
  //   lambda.x : les valeurs propres (NON triées)
  //   E.x      : matrice dont la COLONNE k est le k-ième vecteur propre
  const eig = numeric.eig(C);
  const values = eig.lambda.x;
  const vectors = eig.E.x;

  // Tri par valeur propre décroissante : PC1 = plus grande variance
  const order = values.map((_, i) => i).sort((i, j) => values[j] - values[i]);
  const eigenvalues = order.map((i) => values[i]);

  const components = order.map((i) => {
    const vec = vectors.map((row) => row[i]);                 // colonne i
    // Le signe d'un vecteur propre est arbitraire (v et -v sont équivalents).
    // Convention choisie : la plus grande composante (en |valeur|) est négative.
    const biggest = vec.reduce((m, x) => (Math.abs(x) > Math.abs(m) ? x : m), 0);
    return biggest > 0 ? vec.map((x) => -x) : vec;
  });

  const total = eigenvalues.reduce((s, l) => s + l, 0);
  const explained = eigenvalues.map((l) => l / total);

  // Projection : scores = Z . V   (V = vecteurs propres en colonnes)
  const scores = numeric.dot(Z, numeric.transpose(components));

  return { eigenvalues, explained, components, scores };
};

// =====================================================================
//  Tracé D3 : nuage de points PC1 / PC2, coloré par type de verre
// =====================================================================
const showError = (container, message) => {
  console.error(message);
  d3.select(container)
    .selectAll('div.error')
    .data([null])
    .join('div')
    .attr('class', 'error')
    .style('color', '#b00020')
    .style('font-family', 'sans-serif')
    .style('padding', '12px')
    .text(message);
};

const main = (container) => {
  const margin = { top: 30, right: 40, bottom: 70, left: 80 };
  const width = 900 - margin.left - margin.right;
  const height = 600 - margin.top - margin.bottom;

  // Types de verre du jeu de données (le type 4 n'a aucun échantillon dans glass.csv)
  const typeNames = {
    1: 'building windows float processed',
    2: 'building windows non float processed',
    3: 'vehicle windows float processed',
    4: 'vehicle windows non float processed',
    5: 'containers',
    6: 'tableware',
    7: 'headlamps'
  };

  const palette = {
    1: '#4a5568',
    2: '#e07b39',
    3: '#2f6f4f',
    5: '#5b6fb5',
    6: '#c0392b',
    7: '#7b3f7f',
    4: '#999999'
  };

  // 1. Conteneur SVG
  const svg = d3.select(container)
    .selectAll('svg')
    .data([null])
    .join('svg')
    .attr('width', width + margin.left + margin.right)
    .attr('height', height + margin.top + margin.bottom)
    .style('background', '#ffffff')
    .style('font-family', 'serif');

  const g = svg.selectAll('g.pca-scores')
    .data([null])
    .join('g')
    .attr('class', 'pca-scores')
    .attr('transform', `translate(${margin.left}, ${margin.top})`);

  // 2. Chargement de glass.csv
  d3.csv('./glass.csv').then((rawData) => {
    // Les 9 variables quantitatives (sans 'Type')
    const features = ['RI', 'Na', 'Mg', 'Al', 'Si', 'K', 'Ca', 'Ba', 'Fe'];

    const X = rawData.map((row) => features.map((f) => Number(row[f])));

    // 3. ACP sur les données standardisées
    const { explained, scores } = pca(X);
    console.log('Variance expliquée (%) :', explained.map((e) => (100 * e).toFixed(1)));

    // 4. Un point par échantillon : (PC1, PC2) + son type de verre
    const points = rawData.map((row, i) => ({
      pc1: scores[i][0],
      pc2: scores[i][1],
      type: Number(row.Type)
    }));

    // types réellement présents dans le fichier, dans l'ordre croissant
    const types = Array.from(new Set(points.map((d) => d.type))).sort((a, b) => a - b);

    // 5. Échelles
    const x = d3.scaleLinear()
      .domain(d3.extent(points, (d) => d.pc1)).nice()
      .range([0, width]);
    const y = d3.scaleLinear()
      .domain(d3.extent(points, (d) => d.pc2)).nice()
      .range([height, 0]);

    // 6. Axes (à gauche et en bas)
    g.selectAll('g.x-axis')
      .data([null])
      .join('g')
      .attr('class', 'x-axis')
      .attr('transform', `translate(0, ${height})`)
      .call(d3.axisBottom(x));

    g.selectAll('g.y-axis')
      .data([null])
      .join('g')
      .attr('class', 'y-axis')
      .call(d3.axisLeft(y));

    g.selectAll('text.x-title')
      .data([null])
      .join('text')
      .attr('class', 'x-title')
      .attr('x', width / 2)
      .attr('y', height + 48)
      .attr('text-anchor', 'middle')
      .attr('font-size', '15px')
      .attr('fill', '#222222')
      .text('PC1');

    g.selectAll('text.y-title')
      .data([null])
      .join('text')
      .attr('class', 'y-title')
      .attr('transform', 'rotate(-90)')
      .attr('x', -height / 2)
      .attr('y', -48)
      .attr('text-anchor', 'middle')
      .attr('font-size', '15px')
      .attr('fill', '#222222')
      .text('PC2');

    // 7. Points (couleur = type de verre) + infobulle native au survol
    g.selectAll('circle.sample')
      .data(points)
      .join('circle')
      .attr('class', 'sample')
      .attr('cx', (d) => x(d.pc1))
      .attr('cy', (d) => y(d.pc2))
      .attr('r', 4.5)
      .attr('fill', (d) => palette[d.type])
      .attr('fill-opacity', 0.85)
      .attr('stroke', '#ffffff')
      .attr('stroke-width', 0.6)
      .selectAll('title')
      .data((d) => [d])
      .join('title')
      .text((d) => `${typeNames[d.type]}\nPC1 = ${d.pc1.toFixed(2)}, PC2 = ${d.pc2.toFixed(2)}`);

    // 8. Légende en haut à droite
    const legend = g.selectAll('g.legend')
      .data([null])
      .join('g')
      .attr('class', 'legend')
      .attr('transform', `translate(${width - 260}, 10)`);

    const items = legend.selectAll('g.legend-item')
      .data(types)
      .join((enter) => {
        const gi = enter.append('g').attr('class', 'legend-item');
        gi.append('rect');
        gi.append('text');
        return gi;
      })
      .attr('transform', (d, i) => `translate(0, ${i * 22})`);

    items.select('rect')
      .attr('width', 12)
      .attr('height', 12)
      .attr('y', -10)
      .attr('fill', (d) => palette[d]);

    items.select('text')
      .attr('x', 20)
      .attr('font-size', '13px')
      .attr('fill', '#222222')
      .text((d) => typeNames[d]);

  }).catch((error) => {
    showError(container, `Erreur : ${error.message} (glass.csv doit être servi par un serveur local)`);
  });
};

const loadScript = (src) => new Promise((resolve, reject) => {
  const tag = document.createElement('script');
  tag.src = src;
  tag.onload = resolve;
  tag.onerror = () => reject(new Error(`impossible de charger ${src}`));
  document.head.appendChild(tag);
});

const ensureNumeric = async () => {
  if (typeof numeric !== 'undefined') return;
  const sources = [
    'https://cdn.jsdelivr.net/npm/numeric@1.2.6/numeric-1.2.6.min.js'
  ];
  for (const src of sources) {
    try {
      await loadScript(src);
      if (typeof numeric !== 'undefined') return;
    } catch (e) {
      console.warn(e.message);
    }
  }
  throw new Error(
    "La bibliothèque numeric est introuvable : copiez numeric-1.2.6.min.js " +
    "à côté de index.html (ou vérifiez votre connexion internet)."
  );
};

const container = document.getElementById('container');
ensureNumeric()
  .then(() => main(container))
  .catch((error) => showError(container, error.message));

})();