const main = (container) => {
  const margin = { top: 60, right: 50, bottom: 50, left: 70 };
  const tileSize = 68;
  const tileGap = 3;
  const colsOrder = ['Mg', 'Ca', 'Fe', 'K', 'Na', 'Al'];
  const rowsOrder = ['Ba', 'Al', 'Na', 'K', 'Fe', 'Ca'];

  const width = colsOrder.length * (tileSize + tileGap);
  const height = rowsOrder.length * (tileSize + tileGap);

  // 1. Création du conteneur SVG
  const svg = d3.select(container)
    .selectAll('svg')
    .data([null])
    .join('svg')
    .attr('width', width + margin.left + margin.right)
    .attr('height', height + margin.top + margin.bottom)
    .style('background', '#ffffff')
    .style('font-family', 'sans-serif');

  const g = svg.selectAll('g.correlogram-group')
    .data([null])
    .join('g')
    .attr('class', 'correlogram-group')
    .attr('transform', `translate(${margin.left}, ${margin.top})`);

  // 2. Infobulle (Tooltip) pour afficher la valeur exacte de r au survol
  const tooltip = d3.select(container)
    .selectAll('.corr-tooltip')
    .data([null])
    .join('div')
    .attr('class', 'corr-tooltip')
    .style('position', 'absolute')
    .style('visibility', 'hidden')
    .style('background', 'rgba(35, 35, 35, 0.92)')
    .style('color', '#ffffff')
    .style('padding', '6px 10px')
    .style('border-radius', '4px')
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
  d3.csv('./glass.csv', (row) => ({
    Mg: Number(row.Mg),
    Ca: Number(row.Ca),
    Fe: Number(row.Fe),
    K: Number(row.K),
    Na: Number(row.Na),
    Al: Number(row.Al),
    Ba: Number(row.Ba)
  })).then((data) => {
    // Générer les 21 paires de la matrice triangulaire supérieure gauche (comme sur la Figure 3.6)
    const pairs = [];
    rowsOrder.forEach((rowVar, rIdx) => {
      const maxCols = colsOrder.length - rIdx; // 6 tuiles sur la 1ère ligne (Ba), ..., 1 tuile sur la dernière (Ca)
      for (let cIdx = 0; cIdx < maxCols; cIdx++) {
        const colVar = colsOrder[cIdx];
        const rValue = computeCorrelation(data, rowVar, colVar);
        pairs.push({
          rowVar,
          colVar,
          rIdx,
          cIdx,
          r: rValue
        });
      }
    });

    console.log('21 corrélations calculées :', pairs);

    // 5. Échelle de couleurs divergente CARTO Earth sur [-0.5, 0.0, 0.5]
    const cartoEarthInterpolator = d3.piecewise(d3.interpolateRgb, [
      '#a16928', // -0.5 (Brun foncé)
      '#bd925a',
      '#d6bd8d',
      '#edeac2', //  0.0 (Beige clair neutre)
      '#b5c8b8',
      '#79a7ac',
      '#2887a1'  // +0.5 (Bleu-vert)
    ]);

    const colorScale = d3.scaleSequential(cartoEarthInterpolator)
      .domain([-0.5, 0.5])
      .clamp(true);

    // 6. Dessin des 21 tuiles colorées
    g.selectAll('rect.corr-tile')
      .data(pairs)
      .join('rect')
      .attr('class', 'corr-tile')
      .attr('x', (d) => d.cIdx * (tileSize + tileGap))
      .attr('y', (d) => d.rIdx * (tileSize + tileGap))
      .attr('width', tileSize)
      .attr('height', tileSize)
      .attr('fill', (d) => colorScale(d.r))
      .style('cursor', 'pointer')
      .on('mouseover', function (event, d) {
        d3.select(this)
          .attr('stroke', '#222222')
          .attr('stroke-width', 2);

        tooltip
          .style('visibility', 'visible')
          .html(`<strong>${d.rowVar} vs ${d.colVar}</strong><br/>r = ${d.r.toFixed(4)}`);
      })
      .on('mousemove', (event) => {
        tooltip
          .style('top', `${event.pageY - 40}px`)
          .style('left', `${event.pageX + 12}px`);
      })
      .on('mouseout', function () {
        d3.select(this).attr('stroke', 'none');
        tooltip.style('visibility', 'hidden');
      });

    // 7. Étiquettes des colonnes en haut (Mg, Ca, Fe, K, Na, Al)
    g.selectAll('text.col-label')
      .data(colsOrder)
      .join('text')
      .attr('class', 'col-label')
      .attr('x', (d, i) => i * (tileSize + tileGap) + tileSize / 2)
      .attr('y', -12)
      .attr('text-anchor', 'middle')
      .attr('font-size', '16px')
      .attr('fill', '#222222')
      .text((d) => d);

    // 8. Étiquettes des lignes à gauche (Ba, Al, Na, K, Fe, Ca)
    g.selectAll('text.row-label')
      .data(rowsOrder)
      .join('text')
      .attr('class', 'row-label')
      .attr('x', -14)
      .attr('y', (d, i) => i * (tileSize + tileGap) + tileSize / 2)
      .attr('text-anchor', 'end')
      .attr('alignment-baseline', 'middle')
      .attr('font-size', '16px')
      .attr('fill', '#222222')
      .text((d) => d);

    // 9. Légende horizontale "correlation" en bas à droite (-0.5, 0.0, 0.5)
    const legendWidth = 210;
    const legendHeight = 22;
    const legendX = width - legendWidth;
    const legendY = height - 55;

    const defs = svg.selectAll('defs').data([null]).join('defs');
    const linearGradient = defs.selectAll('#corr-gradient')
      .data([null])
      .join('linearGradient')
      .attr('id', 'corr-gradient')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '100%')
      .attr('y2', '0%');

    const stops = d3.range(0, 1.01, 0.1);
    linearGradient.selectAll('stop')
      .data(stops)
      .join('stop')
      .attr('offset', (d) => `${d * 100}%`)
      .attr('stop-color', (d) => cartoEarthInterpolator(d));

    const legendGroup = g.selectAll('g.legend-group')
      .data([null])
      .join('g')
      .attr('class', 'legend-group')
      .attr('transform', `translate(${legendX}, ${legendY})`);

    // Titre de la légende
    legendGroup.append('text')
      .attr('x', legendWidth / 2)
      .attr('y', -10)
      .attr('text-anchor', 'middle')
      .attr('font-size', '16px')
      .attr('fill', '#222222')
      .text('correlation');

    // Barre de dégradé
    legendGroup.append('rect')
      .attr('width', legendWidth)
      .attr('height', legendHeight)
      .style('fill', 'url(#corr-gradient)');

    // Graduations (-0.5, 0.0, 0.5) et petits traits blancs internes
    const legendScale = d3.scaleLinear()
      .domain([-0.5, 0.5])
      .range([0, legendWidth]);

    const tickValues = [-0.5, 0.0, 0.5];

    tickValues.forEach((val) => {
      const tx = legendScale(val);

      // Trait blanc en haut et en bas de la barre
      legendGroup.append('line')
        .attr('x1', tx).attr('x2', tx)
        .attr('y1', 0).attr('y2', 5)
        .attr('stroke', '#ffffff')
        .attr('stroke-width', 1.5);

      legendGroup.append('line')
        .attr('x1', tx).attr('x2', tx)
        .attr('y1', legendHeight - 5).attr('y2', legendHeight)
        .attr('stroke', '#ffffff')
        .attr('stroke-width', 1.5);

      // Étiquette numérique sous la barre
      legendGroup.append('text')
        .attr('x', tx)
        .attr('y', legendHeight + 20)
        .attr('text-anchor', 'middle')
        .attr('font-size', '15px')
        .attr('fill', '#222222')
        .text(val === -0.5 ? '–0.5' : val.toFixed(1));
    });

  }).catch((error) => {
    console.error('Erreur de chargement de glass.csv :', error);
  });
};

const container = document.getElementById('container');
main(container);