const main = (container) => {
  const margin = { top: 45, right: 165, bottom: 50, left: 60 };
  const width = 760 - margin.left - margin.right;
  const height = 450 - margin.top - margin.bottom;

  const svg = d3.select(container)
    .selectAll('svg')
    .data([null])
    .join('svg')
    .attr('width', width + margin.left + margin.right)
    .attr('height', height + margin.top + margin.bottom)
    .style('background', '#ffffff')
    .style('font-family', 'sans-serif');

  const g = svg.selectAll('g.pca-geom')
    .data([null])
    .join('g')
    .attr('class', 'pca-geom')
    .attr('transform', `translate(${margin.left}, ${margin.top})`);

  // Chargement de glass.csv pour prendre 2 variables corrélées (ex: Al vs Si ou Na vs Ca)
  d3.csv('./glass.csv').then((raw) => {
    const data = raw.map((d) => ({
      x: Number(d.Al), // Représente "Radius" (Aluminium)
      y: Number(d.Ca)  // Représente "Area" (Calcium)
    }));

    // Échelles centrées pour placer l'origine (0,0) au milieu
    const xScale = d3.scaleLinear().domain([-2.5, 3.5]).range([0, width]);
    const yScale = d3.scaleLinear().domain([-2.5, 3.5]).range([height, 0]);

    // Axes originaux (Radius & Area)
    g.append('line')
      .attr('x1', xScale(0)).attr('x2', xScale(0))
      .attr('y1', yScale(-2.5)).attr('y2', yScale(3.5))
      .attr('stroke', '#666666').attr('stroke-width', 1.5);

    g.append('text')
      .attr('x', xScale(0) + 10)
      .attr('y', yScale(3.3))
      .attr('font-size', '14px')
      .attr('font-weight', 'bold')
      .text('Area (Ca)');

    g.append('line')
      .attr('x1', xScale(-2.5)).attr('x2', xScale(3.5))
      .attr('y1', yScale(0)).attr('y2', yScale(0))
      .attr('stroke', '#666666').attr('stroke-width', 1.5);

    g.append('text')
      .attr('x', xScale(3.2))
      .attr('y', yScale(0) - 10)
      .attr('font-size', '14px')
      .attr('font-weight', 'bold')
      .text('Radius (Al)');

    // Vecteur PC1 (axe de variance maximale orienté en diagonale)
    g.append('line')
      .attr('x1', xScale(-1.8)).attr('x2', xScale(2.8))
      .attr('y1', yScale(-1.2)).attr('y2', yScale(2.8))
      .attr('stroke', '#d95f02').attr('stroke-width', 2.5);

    g.append('text')
      .attr('x', xScale(2.8) + 8)
      .attr('y', yScale(2.8))
      .attr('font-size', '15px')
      .attr('font-weight', 'bold')
      .attr('fill', '#d95f02')
      .text('PC1 (Variance max)');

    // Vecteur PC2 (axe orthogonal)
    g.append('line')
      .attr('x1', xScale(-1.2)).attr('x2', xScale(1.2))
      .attr('y1', yScale(1.5)).attr('y2', yScale(-1.5))
      .attr('stroke', '#7570b3').attr('stroke-width', 2.2);

    g.append('text')
      .attr('x', xScale(1.2) + 8)
      .attr('y', yScale(-1.5))
      .attr('font-size', '15px')
      .attr('font-weight', 'bold')
      .attr('fill', '#7570b3')
      .text('PC2');

    // Nuage de points (échantillon de glass.csv)
    g.selectAll('circle.dot')
      .data(data.slice(0, 100))
      .join('circle')
      .attr('cx', (d) => xScale(d.x - 1.4)) // Centrage schématique pour l'illustration
      .attr('cy', (d) => yScale(d.y - 8.5))
      .attr('r', 4)
      .attr('fill', '#3182bd')
      .attr('fill-opacity', 0.7);

    // Titre
    svg.append('text')
      .attr('x', (width + margin.left + margin.right) / 2)
      .attr('y', 22)
      .attr('text-anchor', 'middle')
      .attr('font-size', '16px')
      .attr('font-weight', 'bold')
      .text('Figure 3.8 : Transformation géométrique et axes de l\'ACP (PCA)');
  });
};

const container = document.getElementById('container');
main(container);