const main = (container) => {
  const margin = { top: 40, right: 170, bottom: 60, left: 70 };
  const width = 820 - margin.left - margin.right;
  const height = 500 - margin.top - margin.bottom;

  const svg = d3.select(container)
    .selectAll('svg')
    .data([null])
    .join('svg')
    .attr('width', width + margin.left + margin.right)
    .attr('height', height + margin.top + margin.bottom)
    .style('background', '#ffffff')
    .style('font-family', 'sans-serif');

  const g = svg.selectAll('g.pca-scores')
    .data([null])
    .join('g')
    .attr('class', 'pca-scores')
    .attr('transform', `translate(${margin.left}, ${margin.top})`);

  const tooltip = d3.select(container)
    .selectAll('.pca-tooltip')
    .data([null])
    .join('div')
    .attr('class', 'pca-tooltip')
    .style('position', 'absolute')
    .style('visibility', 'hidden')
    .style('background', 'rgba(30, 30, 30, 0.9)')
    .style('color', '#ffffff')
    .style('padding', '6px 10px')
    .style('border-radius', '4px')
    .style('font-size', '12px')
    .style('pointer-events', 'none');

  // Algorithme Jacobi pour vecteurs propres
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
      const c = Math.cos(theta), s = Math.sin(theta);
      const App = A[p][p], Aqq = A[q][q], Apq = A[p][q];
      A[p][p] = c * c * App - 2 * s * c * Apq + s * s * Aqq;
      A[q][q] = s * s * App + 2 * s * c * Apq + c * c * Aqq;
      A[p][q] = 0; A[q][p] = 0;

      for (let i = 0; i < n; i++) {
        if (i !== p && i !== q) {
          const Aip = A[i][p], Aiq = A[i][q];
          A[i][p] = c * Aip - s * Aiq; A[p][i] = A[i][p];
          A[i][q] = s * Aip + c * Aiq; A[q][i] = A[i][q];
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

    return {
      eigenvectors: V.map((row) => indices.map((i) => row[i]))
    };
  };

  d3.csv('./glass.csv').then((raw) => {
    const elements = ['Mg', 'Ca', 'Fe', 'K', 'Na', 'Al', 'Ba'];
    const n = raw.length;

    // Correspondance Type -> fragment type (Figure 3.10)
    const mapFragmentType = (t) => {
      const code = Number(t);
      if (code === 7) return 'headlamp';
      if (code === 6) return 'tableware';
      if (code === 5) return 'container';
      return 'window'; // Types 1, 2, 3
    };

    // 1. Standardisation
    const stats = {};
    elements.forEach((el) => {
      const vals = raw.map((d) => Number(d[el]));
      stats[el] = { mean: d3.mean(vals), std: d3.deviation(vals) };
    });

    const Z = raw.map((d) =>
      elements.map((el) => (Number(d[el]) - stats[el].mean) / stats[el].std)
    );

    // 2. Matrice de covariance et vecteurs propres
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

    const { eigenvectors } = jacobiEigen(cov);
    const signPC1 = eigenvectors[elements.indexOf('Mg')][0] < 0 ? -1 : 1;
    const signPC2 = eigenvectors[elements.indexOf('Ca')][1] < 0 ? -1 : 1;

    // 3. Projection des 214 individus sur PC1 et PC2
    const projected = raw.map((row, idx) => {
      let pc1 = 0, pc2 = 0;
      for (let j = 0; j < p; j++) {
        pc1 += Z[idx][j] * eigenvectors[j][0] * signPC1;
        pc2 += Z[idx][j] * eigenvectors[j][1] * signPC2;
      }
      return {
        id: idx + 1,
        fragmentType: mapFragmentType(row.Type),
        pc1,
        pc2
      };
    });

    // 4. Échelles X et Y (Figure 3.10)
    const xScale = d3.scaleLinear().domain([-5.4, 2.2]).range([0, width]);
    const yScale = d3.scaleLinear().domain([-6.2, 5.3]).range([height, 0]);

    const xTicks = [-4, -2, 0, 2];
    const yTicks = [-6, -3, 0, 3];

    // Grille
    g.selectAll('line.grid-h')
      .data(yTicks)
      .join('line')
      .attr('x1', 0).attr('x2', width)
      .attr('y1', (d) => yScale(d)).attr('y2', (d) => yScale(d))
      .attr('stroke', '#e5e5e5');

    g.selectAll('line.grid-v')
      .data(xTicks)
      .join('line')
      .attr('x1', (d) => xScale(d)).attr('x2', (d) => xScale(d))
      .attr('y1', 0).attr('y2', height)
      .attr('stroke', '#e5e5e5');

    // Axes X et Y
    const xAxis = g.append('g')
      .attr('transform', `translate(0, ${height})`)
      .call(d3.axisBottom(xScale).tickValues(xTicks))
      .attr('font-size', '13px');
    xAxis.select('.domain').remove();

    const yAxis = g.append('g')
      .call(d3.axisLeft(yScale).tickValues(yTicks))
      .attr('font-size', '13px');
    yAxis.select('.domain').remove();

    g.append('text')
      .attr('x', width / 2)
      .attr('y', height + 44)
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

    // 5. Configuration des 4 catégories (forme + couleur)
    const categories = [
      { key: 'headlamp',  symbol: d3.symbolSquare,   stroke: '#D55E00', fill: '#f7d4b8' },
      { key: 'tableware', symbol: d3.symbolDiamond,  stroke: '#009E73', fill: '#b8e8d9' },
      { key: 'container', symbol: d3.symbolTriangle, stroke: '#0072B2', fill: '#b8dcf0' },
      { key: 'window',    symbol: d3.symbolCircle,   stroke: '#c89600', fill: '#faecc0' }
    ];
    const styleByType = Object.fromEntries(categories.map((c) => [c.key, c]));

    const symbolGenerator = d3.symbol().size(52);

    // 6. Tracé des points projetés
    g.selectAll('path.fragment-pt')
      .data(projected)
      .join('path')
      .attr('class', 'fragment-pt')
      .attr('transform', (d) => `translate(${xScale(d.pc1)}, ${yScale(d.pc2)})`)
      .attr('d', (d) => symbolGenerator.type(styleByType[d.fragmentType].symbol)())
      .attr('fill', (d) => styleByType[d.fragmentType].fill)
      .attr('stroke', (d) => styleByType[d.fragmentType].stroke)
      .attr('stroke-width', 1.4)
      .style('cursor', 'pointer')
      .on('mouseover', (event, d) => {
        tooltip
          .style('visibility', 'visible')
          .html(
            `<strong>${d.fragmentType}</strong> (#${d.id})<br/>` +
            `PC1 : ${d.pc1.toFixed(2)}<br/>` +
            `PC2 : ${d.pc2.toFixed(2)}`
          );
      })
      .on('mousemove', (event) => {
        tooltip
          .style('top', `${event.pageY - 40}px`)
          .style('left', `${event.pageX + 12}px`);
      })
      .on('mouseout', () => tooltip.style('visibility', 'hidden'));

    // 7. Légende à droite (fragment type)
    const legend = g.append('g')
      .attr('transform', `translate(${width + 25}, ${height * 0.35})`);

    legend.append('text')
      .attr('x', 0)
      .attr('y', -14)
      .attr('font-size', '15px')
      .text('fragment type');

    categories.forEach((cat, i) => {
      const row = legend.append('g')
        .attr('transform', `translate(8, ${i * 25 + 6})`);

      row.append('path')
        .attr('d', symbolGenerator.type(cat.symbol)())
        .attr('fill', cat.fill)
        .attr('stroke', cat.stroke)
        .attr('stroke-width', 1.5);

      row.append('text')
        .attr('x', 18)
        .attr('y', 5)
        .attr('font-size', '14px')
        .attr('fill', '#222222')
        .text(cat.key);
    });
  });
};

const container = document.getElementById('container');
main(container);