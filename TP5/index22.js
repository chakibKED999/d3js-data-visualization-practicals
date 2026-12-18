// =====================================================================
//  ACP (Analyse en Composantes Principales) écrite à la main
//  -> les échantillons de verre sont projetés sur PC1 et PC2
// =====================================================================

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

// b) Matrice de covariance (p x p). Sur données standardisées,
//    c'est exactement la matrice de corrélation.
const covarianceMatrix = (Z) => {
  const n = Z.length;
  const p = Z[0].length;
  const C = Array.from({ length: p }, () => Array(p).fill(0));
  for (let a = 0; a < p; a++) {
    for (let b = 0; b <= a; b++) {
      let s = 0;
      for (let i = 0; i < n; i++) s += Z[i][a] * Z[i][b];
      C[a][b] = C[b][a] = s / (n - 1);
    }
  }
  return C;
};

// c) Valeurs propres / vecteurs propres d'une matrice symétrique (méthode de Jacobi)
//    A V = V Λ   ->  Λ = valeurs propres, colonnes de V = vecteurs propres
const jacobiEigen = (A, maxSweeps = 100, tol = 1e-18) => {
  const n = A.length;
  const a = A.map((row) => row.slice());
  const v = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))
  );

  for (let sweep = 0; sweep < maxSweeps; sweep++) {
    // somme des carrés des termes hors diagonale : on s'arrête quand c'est ~ 0
    let off = 0;
    for (let p = 0; p < n - 1; p++)
      for (let q = p + 1; q < n; q++) off += a[p][q] ** 2;
    if (off < tol) break;

    for (let p = 0; p < n - 1; p++) {
      for (let q = p + 1; q < n; q++) {
        if (Math.abs(a[p][q]) < 1e-300) continue;

        // rotation de Givens qui annule a[p][q]
        const theta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
        const t = (theta >= 0 ? 1 : -1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;

        for (let k = 0; k < n; k++) {
          const akp = a[k][p];
          const akq = a[k][q];
          a[k][p] = c * akp - s * akq;
          a[k][q] = s * akp + c * akq;
        }
        for (let k = 0; k < n; k++) {
          const apk = a[p][k];
          const aqk = a[q][k];
          a[p][k] = c * apk - s * aqk;
          a[q][k] = s * apk + c * aqk;
        }
        for (let k = 0; k < n; k++) {
          const vkp = v[k][p];
          const vkq = v[k][q];
          v[k][p] = c * vkp - s * vkq;
          v[k][q] = s * vkp + c * vkq;
        }
      }
    }
  }
  return { values: a.map((row, i) => row[i]), vectors: v };
};

// d) ACP complète.
//    components[k][j] = poids (loading) de la variable j sur PC(k+1)
//    scores[i][k]     = coordonnée de l'échantillon i sur PC(k+1)
//                     = produit scalaire (ligne standardisée i) . (vecteur propre k)
const pca = (X) => {
  const Z = standardize(X);
  const C = covarianceMatrix(Z);
  const { values, vectors } = jacobiEigen(C);

  const order = values.map((_, i) => i).sort((i, j) => values[j] - values[i]);
  const eigenvalues = order.map((i) => values[i]);

  const components = order.map((i) => {
    const vec = vectors.map((row) => row[i]); // colonne i = i-ème vecteur propre
    // Le signe d'un vecteur propre est arbitraire (v et -v sont équivalents).
    // Convention choisie : la plus grande composante (en |valeur|) est négative.
    const biggest = vec.reduce((m, x) => (Math.abs(x) > Math.abs(m) ? x : m), 0);
    return biggest > 0 ? vec.map((x) => -x) : vec;
  });

  const total = eigenvalues.reduce((s, l) => s + l, 0);
  const explained = eigenvalues.map((l) => l / total);

  // Projection des données : final dataset = feature vector^T . données standardisées^T
  const scores = Z.map((row) =>
    components.map((vec) => row.reduce((s, z, j) => s + z * vec[j], 0))
  );

  return { eigenvalues, explained, components, scores };
};

// =====================================================================
//  Tracé D3 : nuage de points PC1 / PC2, coloré par type de verre
// =====================================================================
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
    console.error('Erreur chargement glass.csv :', error);
  });
};

const container = document.getElementById('container');
main(container);