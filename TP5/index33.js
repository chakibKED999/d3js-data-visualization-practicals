// =====================================================================
//  ACP (Analyse en Composantes Principales) écrite à la main
//  -> utilisée pour tracer la composition de PC1 et PC2 (loadings)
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

// d) ACP complète : renvoie les valeurs propres triées (décroissant),
//    la part de variance expliquée et les composantes principales.
//    components[k][j] = poids (loading) de la variable j sur PC(k+1)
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
  return { eigenvalues, explained, components };
};

// =====================================================================
//  Tracé D3 : composition de PC1 et PC2 (une flèche par variable)
// =====================================================================
const main = (container) => {
  const margin = { top: 30, right: 40, bottom: 70, left: 80 };
  const width = 760 - margin.left - margin.right;
  const height = 560 - margin.top - margin.bottom;

  // 1. Conteneur SVG
  const svg = d3.select(container)
    .selectAll('svg')
    .data([null])
    .join('svg')
    .attr('width', width + margin.left + margin.right)
    .attr('height', height + margin.top + margin.bottom)
    .style('background', '#ffffff')
    .style('font-family', 'sans-serif');

  const g = svg.selectAll('g.pca-loadings')
    .data([null])
    .join('g')
    .attr('class', 'pca-loadings')
    .attr('transform', `translate(${margin.left}, ${margin.top})`);

  // 2. Pointe de flèche (réutilisée par toutes les lignes)
  svg.selectAll('defs')
    .data([null])
    .join('defs')
    .selectAll('marker')
    .data([null])
    .join('marker')
    .attr('id', 'arrow-head')
    .attr('viewBox', '0 -5 10 10')
    .attr('refX', 10)
    .attr('refY', 0)
    .attr('markerWidth', 9)
    .attr('markerHeight', 9)
    .attr('markerUnits', 'userSpaceOnUse')
    .attr('orient', 'auto')
    .selectAll('path')
    .data([null])
    .join('path')
    .attr('d', 'M0,-5L10,0L0,5Z')
    .attr('fill', '#2b7bba');

  // 3. Échelles (les loadings sont des composantes d'un vecteur unitaire : |valeur| <= 1)
  const x = d3.scaleLinear().domain([-1, 1]).range([0, width]);
  const y = d3.scaleLinear().domain([-1, 1]).range([height, 0]);

  // 4. Chargement de glass.csv
  d3.csv('./glass.csv').then((rawData) => {
    // Les 9 variables quantitatives (sans 'Type'). Pour la figure 3.9 du cours
    // (7 oxydes seulement), retirer 'RI' et 'Si' de cette liste.
    const features = ['RI', 'Na', 'Mg', 'Al', 'Si', 'K', 'Ca', 'Ba', 'Fe'];

    const X = rawData.map((row) => features.map((f) => Number(row[f])));

    // 5. ACP sur les données standardisées
    const { eigenvalues, explained, components } = pca(X);
    const pc1 = components[0];
    const pc2 = components[1];

    console.log('Valeurs propres :', eigenvalues.map((l) => l.toFixed(3)));
    console.log('Variance expliquée (%) :', explained.map((e) => (100 * e).toFixed(1)));
    console.table(features.map((f, j) => ({
      variable: f,
      PC1: +pc1[j].toFixed(3),
      PC2: +pc2[j].toFixed(3)
    })));

    // 6. Une flèche par variable : de l'origine (0, 0) vers (PC1, PC2)
    const arrows = [];
    features.forEach((name, j) => {
      const tipX = x(pc1[j]);
      const tipY = y(pc2[j]);
      const dx = tipX - x(0);
      const dy = tipY - y(0);
      const len = Math.hypot(dx, dy) || 1;

      // étiquette placée juste après la pointe, dans le prolongement de la flèche
      let lx = tipX + (dx / len) * 14;
      let ly = tipY + (dy / len) * 14 + 4;

      // si deux étiquettes se chevauchent (ex. Si et K), on décale la seconde
      arrows.forEach((other) => {
        if (Math.hypot(other.lx - lx, other.ly - ly) < 16) ly += 16;
      });

      arrows.push({ name, pc1: pc1[j], pc2: pc2[j], tipX, tipY, lx, ly });
    });

    // 7. Axes (à gauche et en bas), graduations tous les 0.2
    g.selectAll('g.x-axis')
      .data([null])
      .join('g')
      .attr('class', 'x-axis')
      .attr('transform', `translate(0, ${height})`)
      .call(d3.axisBottom(x).ticks(10).tickFormat(d3.format('.1f')));

    g.selectAll('g.y-axis')
      .data([null])
      .join('g')
      .attr('class', 'y-axis')
      .call(d3.axisLeft(y).ticks(10).tickFormat(d3.format('.1f')));

    // lignes de référence en x = 0 et y = 0
    g.selectAll('line.zero')
      .data([
        { x1: x(0), y1: 0, x2: x(0), y2: height },
        { x1: 0, y1: y(0), x2: width, y2: y(0) }
      ])
      .join('line')
      .attr('class', 'zero')
      .attr('x1', (d) => d.x1)
      .attr('y1', (d) => d.y1)
      .attr('x2', (d) => d.x2)
      .attr('y2', (d) => d.y2)
      .attr('stroke', '#dddddd')
      .attr('stroke-dasharray', '4 3');

    // titres des axes (avec la variance expliquée)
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
      .attr('y', -52)
      .attr('text-anchor', 'middle')
      .attr('font-size', '15px')
      .attr('fill', '#222222')
      .text('PC2');

    // 8. Tracé des flèches + étiquettes (+ infobulle native au survol)
    const groups = g.selectAll('g.loading')
      .data(arrows, (d) => d.name)
      .join((enter) => {
        const gg = enter.append('g').attr('class', 'loading');
        gg.append('line');
        gg.append('text');
        gg.append('title');
        return gg;
      });

    groups.select('line')
      .attr('x1', x(0))
      .attr('y1', y(0))
      .attr('x2', (d) => d.tipX)
      .attr('y2', (d) => d.tipY)
      .attr('stroke', '#2b7bba')
      .attr('stroke-width', 1.6)
      .attr('marker-end', 'url(#arrow-head)');

    groups.select('text')
      .attr('x', (d) => d.lx)
      .attr('y', (d) => d.ly)
      .attr('text-anchor', 'middle')
      .attr('font-size', '14px')
      .attr('font-weight', 'bold')
      .attr('fill', '#c0561b')
      .text((d) => d.name);

    groups.select('title')
      .text((d) => `${d.name} : PC1 = ${d.pc1.toFixed(3)}, PC2 = ${d.pc2.toFixed(3)}`);

  }).catch((error) => {
    console.error('Erreur chargement glass.csv :', error);
  });
};

const container = document.getElementById('container');
main(container);