const main = (container) => {
  const margin = { top: 50, right: 50, bottom: 60, left: 70 };
  const width = 560 - margin.left - margin.right;
  const height = 550 - margin.top - margin.bottom;

  const svg = d3.select(container)
    .selectAll('svg')
    .data([null])
    .join('svg')
    .attr('width', width + margin.left + margin.right)
    .attr('height', height + margin.top + margin.bottom)
    .style('background', '#ffffff')
    .style('font-family', 'sans-serif');

  // Définition du marqueur de pointe de flèche bleue
  const defs = svg.selectAll('defs').data([null]).join('defs');
  defs.selectAll('marker#pca-arrow')
    .data([null])
    .join('marker')
    .attr('id', 'pca-arrow')
    .attr('viewBox', '0 -5 10 10')
    .attr('refX', 8)
    .attr('refY', 0)
    .attr('markerWidth', 6.5)
    .attr('markerHeight', 6.5)
    .attr('orient', 'auto')
    .append('path')
    .attr('d', 'M0,-4.5L10,0L0,4.5Z')
    .attr('fill', '#0072B2');

  const g = svg.selectAll('g.pca-loadings')
    .data([null])
    .join('g')
    .attr('class', 'pca-loadings')
    .attr('transform', `translate(${margin.left}, ${margin.top})`);

  // Algorithme Jacobi simple pour calculer valeurs propres et vecteurs propres d'une matrice symétrique 7x7
  const jacobiEigen = (matrix, maxIter = 100) => {
    const n = matrix.length;
    const A = matrix.map((row) => [...row]);
    const V = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (__, j) => (i === j ? 1 : 0))
    );

    for (let iter = 0; iter < maxIter; iter++) {
      let maxVal = 0, p = 0, q = 1;
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          if (Math.abs(A[i][j]) > maxVal) {
            maxVal = Math.abs(A[i][j]);
            p = i;
            q = j;
          }
        }
      }
      if (maxVal < 1e-10) break;

      const theta = 0.5 * Math.atan2(2 * A[p][q], A[q][q] - A[p][p]);
      const c = Math.cos(theta);
      const s = Math.sin(theta);

      const App = A[p][p], Aqq = A[q][q], Apq = A[p][q];
      A[p][p] = c * c * App - 2 * s * c * Apq + s * s * Aqq;
      A[q][q] = s * s * App + 2 * s * c * Apq + c * c * Aqq;
      A[p][q] = 0;
      A[q][p] = 0;

      for (let i = 0; i < n; i++) {
        if (i !== p && i !== q) {
          const Aip = A[i][p], Aiq = A[i][q];
          A[i][p] = c * Aip - s * Aiq;
          A[p][i] = A[i][p];
          A[i][q] = s * Aip + c * Aiq;
          A[q][i] = A[i][q];
        }
        const Vip = V[i][p], Viq = V[i][q];
        V[i][p] = c * Vip - s * Viq;
        V[i][q] = s * Vip + c * Viq;
      }
    }

    const eigenvalues = A.map((row, i) => row[i]);
    const indices = eigenvalues
      .map((val, idx) => ({ val, idx }))
      .sort((a, b) => b.val - a.val)
      .map((d) => d.idx);

    const sortedValues = indices.map((i) => eigenvalues[i]);
    const sortedVectors = V.map((row) => indices.map((i) => row[i]));
    return { eigenvalues: sortedValues, eigenvectors: sortedVectors };
  };

  d3.csv('./glass.csv').then((raw) => {
    const elements = ['Mg', 'Ca', 'Fe', 'K', 'Na', 'Al', 'Ba'];
    const n = raw.length;

    // 1. Standardisation z = (x - mean) / std
    const stats = {};
    elements.forEach((el) => {
      const vals = raw.map((d) => Number(d[el]));
      stats[el] = { mean: d3.mean(vals), std: d3.deviation(vals) };
    });

    const Z = raw.map((d) =>
      elements.map((el) => (Number(d[el]) - stats[el].mean) / stats[el].std)
    );

    // 2. Matrice de covariance 7x7
    const p = elements.length;
    const cov = Array.from({ length: p }, () => Array(p).fill(0));
    for (let i = 0; i < p; i++) {
      for (let j = i; j < p; j++) {
        let sum = 0;
        for (let k = 0; k < n; k++) sum += Z[k][i] * Z[k][j];
        cov[i][j] = sum / (n - 1);
        cov[j][i] = cov[i][j];
      }
    }

    // 3. Vecteurs propres v1 (PC1) et v2 (PC2)
    const { eigenvectors } = jacobiEigen(cov);

    // Convention de signe de la Figure 3.9 : Mg > 0 sur PC1 et Ca > 0 sur PC2
    const signPC1 = eigenvectors[elements.indexOf('Mg')][0] < 0 ? -1 : 1;
    const signPC2 = eigenvectors[elements.indexOf('Ca')][1] < 0 ? -1 : 1;

    const loadings = elements.map((el, i) => ({
      element: el,
      pc1: eigenvectors[i][0] * signPC1,
      pc2: eigenvectors[i][1] * signPC2
    }));

    // 4. Échelles X et Y (grille carrée [-0.75, 0.75] comme sur la Figure 3.9)
    const xScale = d3.scaleLinear().domain([-0.75, 0.75]).range([0, width]);
    const yScale = d3.scaleLinear().domain([-0.75, 0.75]).range([height, 0]);

    const ticks = [-0.5, 0.0, 0.5];

    // Grille horizontale et verticale
    g.selectAll('line.grid-h')
      .data(ticks)
      .join('line')
      .attr('x1', 0).attr('x2', width)
      .attr('y1', (d) => yScale(d)).attr('y2', (d) => yScale(d))
      .attr('stroke', '#e0e0e0');

    g.selectAll('line.grid-v')
      .data(ticks)
      .join('line')
      .attr('x1', (d) => xScale(d)).attr('x2', (d) => xScale(d))
      .attr('y1', 0).attr('y2', height)
      .attr('stroke', '#e0e0e0');

    // Axes X et Y sans cadre extérieur
    const xAxis = g.append('g')
      .attr('transform', `translate(0, ${height})`)
      .call(d3.axisBottom(xScale).tickValues(ticks).tickFormat(d3.format('.1f')))
      .attr('font-size', '13px');
    xAxis.select('.domain').remove();
    xAxis.selectAll('line').remove();

    const yAxis = g.append('g')
      .call(d3.axisLeft(yScale).tickValues(ticks).tickFormat(d3.format('.1f')))
      .attr('font-size', '13px');
    yAxis.select('.domain').remove();
    yAxis.selectAll('line').remove();

    // Titres des axes PC 1 et PC 2
    g.append('text')
      .attr('x', width / 2)
      .attr('y', height + 42)
      .attr('text-anchor', 'middle')
      .attr('font-size', '16px')
      .text('PC 1');

    g.append('text')
      .attr('transform', 'rotate(-90)')
      .attr('x', -height / 2)
      .attr('y', -45)
      .attr('text-anchor', 'middle')
      .attr('font-size', '16px')
      .text('PC 2');

    // 5. Tracé des flèches des 7 éléments
    g.selectAll('line.arrow')
      .data(loadings)
      .join('line')
      .attr('class', 'arrow')
      .attr('x1', xScale(0))
      .attr('y1', yScale(0))
      .attr('x2', (d) => xScale(d.pc1))
      .attr('y2', (d) => yScale(d.pc2))
      .attr('stroke', '#0072B2')
      .attr('stroke-width', 2)
      .attr('marker-end', 'url(#pca-arrow)');

    // Décalages esthétiques des étiquettes au bout de chaque flèche
    const labelOffsets = {
      Ca: { dx: 0, dy: -10 },
      Fe: { dx: 14, dy: -4 },
      Mg: { dx: 18, dy: 8 },
      K:  { dx: -4, dy: 16 },
      Al: { dx: -16, dy: 6 },
      Ba: { dx: -18, dy: 0 },
      Na: { dx: -14, dy: 14 }
    };

    g.selectAll('text.el-label')
      .data(loadings)
      .join('text')
      .attr('class', 'el-label')
      .attr('x', (d) => xScale(d.pc1) + labelOffsets[d.element].dx)
      .attr('y', (d) => yScale(d.pc2) + labelOffsets[d.element].dy)
      .attr('text-anchor', 'middle')
      .attr('alignment-baseline', 'middle')
      .attr('font-size', '14px')
      .attr('fill', '#7f4f24')
      .text((d) => d.element);
  });
};

const container = document.getElementById('container');
main(container);