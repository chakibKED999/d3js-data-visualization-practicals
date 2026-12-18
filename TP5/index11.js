const main = (container) => {
  const margin = { top: 80, right: 60, bottom: 50, left: 90 };
  const cellSize = 52;
  const maxRadius = 30; // Rayon maximal pour |r| = 1 (donne r ≈ 24px pour Ca vs RI où r = 0.81)

  // 1. Création du conteneur SVG (dimensions alignées sur l'aperçu 647 x 554)
  const width = 647 - margin.left - margin.right;
  const height = 554 - margin.top - margin.bottom;

  const svg = d3.select(container)
    .selectAll('svg')
    .data([null])
    .join('svg')
    .attr('width', width + margin.left + margin.right)
    .attr('height', height + margin.top + margin.bottom)
    .style('background', '#ffffff')
    .style('font-family', 'serif');

  const g = svg.selectAll('g.correlogram-matrix')
    .data([null])
    .join('g')
    .attr('class', 'correlogram-matrix')
    .attr('transform', `translate(${margin.left}, ${margin.top})`);

  // 2. Infobulle (Tooltip) pour afficher la valeur exacte de r au survol
  const tooltip = d3.select(container)
    .selectAll('.corr-tooltip')
    .data([null])
    .join('div')
    .attr('class', 'corr-tooltip')
    .style('position', 'absolute')
    .style('visibility', 'hidden')
    .style('background', 'rgba(30, 30, 30, 0.9)')
    .style('color', '#ffffff')
    .style('padding', '6px 10px')
    .style('border-radius', '4px')
    .style('font-family', 'sans-serif')
    .style('font-size', '12px')
    .style('pointer-events', 'none')
    .style('z-index', '10');

  // 3. Fonction de calcul du coefficient de corrélation de Pearson r = Cov(X,Y) / (sigma_X * sigma_Y)
  const computeCorrelation = (data, varX, varY) => {
    const meanX = d3.mean(data, (d) => d[varX]);
    const meanY = d3.mean(data, (d) => d[varY]);

    let num = 0;
    let denX = 0;
    let denY = 0;

    for (let i = 0; i < data.length; i++) {
      const dx = data[i][varX] - meanX;
      const dy = data[i][varY] - meanY;
      num += dx * dy;
      denX += dx * dx;
      denY += dy * dy;
    }
    return num / Math.sqrt(denX * denY);
  };

  // 4. Chargement du dataset glass.csv
  d3.csv('./glass.csv').then((rawData) => {
    // Les 9 variables quantitatives dans l'ordre exact du CSV (sans 'Type')
    const features = ['RI', 'Na', 'Mg', 'Al', 'Si', 'K', 'Ca', 'Ba', 'Fe'];

    // Conversion numérique
    const data = rawData.map((row) => {
      const obj = {};
      features.forEach((f) => {
        obj[f] = Number(row[f]);
      });
      return obj;
    });

    // Colonnes (en haut) : ['RI', 'Na', 'Mg', 'Al', 'Si', 'K', 'Ca', 'Ba']
    const colsOrder = features.slice(0, -1);
    // Lignes (à gauche, de haut en bas) : ['Fe', 'Ba', 'Ca', 'K', 'Si', 'Al', 'Mg', 'Na']
    const rowsOrder = features.slice(1).reverse();

    // 5. Calcul des 36 corrélations de la matrice triangulaire supérieure gauche
    const pairs = [];
    rowsOrder.forEach((rowVar, rIdx) => {
      const maxCols = colsOrder.length - rIdx; // 8 cercles pour Fe, 7 pour Ba, ..., 1 pour Na
      for (let cIdx = 0; cIdx < maxCols; cIdx++) {
        const colVar = colsOrder[cIdx];
        const rVal = computeCorrelation(data, rowVar, colVar);
        pairs.push({
          rowVar,
          colVar,
          rIdx,
          cIdx,
          r: rVal,
          absR: Math.abs(rVal)
        });
      }
    });

    console.log('36 paires de corrélations :', pairs);

    // 6. Échelles de rayon (linéaire sur |r|) et de couleur (divergente sur [-1, 0, 1])
    const radiusScale = d3.scaleLinear()
      .domain([0, 1])
      .range([0, maxRadius]);

    const colorScale = d3.scaleLinear()
      .domain([-1, 0, 1])
      .range(['#b35838', '#f7f4f0', '#4a5568']);

    // 7. Tracé des 36 cercles
    g.selectAll('circle.corr-dot')
      .data(pairs)
      .join('circle')
      .attr('class', 'corr-dot')
      .attr('cx', (d) => d.cIdx * cellSize)
      .attr('cy', (d) => d.rIdx * cellSize)
      .attr('r', (d) => radiusScale(d.absR))
      .attr('fill', (d) => colorScale(d.r))
      .attr('stroke', '#333333')
      .attr('stroke-width', (d) => (d.absR < 0.01 ? 0 : 1.1))
      .style('cursor', 'pointer')
      .on('mouseover', function (event, d) {
        d3.select(this).attr('stroke-width', 2.2);
        tooltip
          .style('visibility', 'visible')
          .html(
            `<strong>${d.rowVar} vs ${d.colVar}</strong><br/>` +
            `r = ${d.r.toFixed(4)}<br/>` +
            `|r| = ${d.absR.toFixed(4)}`
          );
      })
      .on('mousemove', (event) => {
        tooltip
          .style('top', `${event.pageY - 42}px`)
          .style('left', `${event.pageX + 14}px`);
      })
      .on('mouseout', function (event, d) {
        d3.select(this).attr('stroke-width', d.absR < 0.01 ? 0 : 1.1);
        tooltip.style('visibility', 'hidden');
      });

    // 8. Étiquettes des colonnes en haut (RI, Na, Mg, Al, Si, K, Ca, Ba)
    g.selectAll('text.col-label')
      .data(colsOrder)
      .join('text')
      .attr('class', 'col-label')
      .attr('x', (d, i) => i * cellSize)
      .attr('y', -38)
      .attr('text-anchor', 'middle')
      .attr('font-size', '15px')
      .attr('fill', '#222222')
      .text((d) => d);

    // 9. Étiquettes des lignes à gauche (Fe, Ba, Ca, K, Si, Al, Mg, Na)
    g.selectAll('text.row-label')
      .data(rowsOrder)
      .join('text')
      .attr('class', 'row-label')
      .attr('x', -42)
      .attr('y', (d, i) => i * cellSize)
      .attr('text-anchor', 'end')
      .attr('alignment-baseline', 'middle')
      .attr('font-size', '15px')
      .attr('fill', '#222222')
      .text((d) => d);

  }).catch((error) => {
    console.error('Erreur chargement glass.csv :', error);
  });
};

const container = document.getElementById('container');
main(container);