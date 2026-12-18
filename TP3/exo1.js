const main = (container) => {
  const margin = { top: 50, right: 40, bottom: 60, left: 80 };
  const width = 960 - margin.left - margin.right;
  const height = 500 - margin.top - margin.bottom;

  const svg = d3.select(container)
    .selectAll('svg')
    .data([null])
    .join('svg')
    .attr('width', width + margin.left + margin.right)
    .attr('height', height + margin.top + margin.bottom)
    .append('g')
    .attr('transform', `translate(${margin.left},${margin.top})`);

  d3.select(container).select('svg').style('background', '#ffffff');

  // 1. Fonction noyau gaussien : K(t) = (1 / sqrt(2 * pi)) * exp(-t^2 / 2)
  const gaussianKernel = (t) => (1 / Math.sqrt(2 * Math.PI)) * Math.exp(-0.5 * t * t);

  // 2. Fonction KDE mise à l'échelle (scaled density = n * f_hat(x)) :
  // On utilise d3.sum au lieu de d3.mean pour pondérer par l'effectif n de chaque genre
  const computeScaledKDE = (xGrid, sample, bandwidth) => {
    return xGrid.map((x) => ({
      age: x,
      density: d3.sum(sample, (xi) => gaussianKernel((x - xi) / bandwidth)) / bandwidth
    }));
  };

  // 3. Chargement des données Titanic (colonnes Age et Gender)
  d3.csv('./titanic-data.csv', (row) => ({
    gender: row.Gender,
    age: Number(row.Age)
  })).then((data) => {
    // Filtrer les âges valides (> 0)
    const validData = data.filter((d) => !isNaN(d.age) && d.age > 0);

    // Séparer les âges pour 'male' et 'female'
    const maleAges = validData
      .filter((d) => d.gender === 'male')
      .map((d) => d.age);

    const femaleAges = validData
      .filter((d) => d.gender === 'female')
      .map((d) => d.age);

    // Grille des âges (0 à 75 ans) et paramètre de lissage h = 2.0
    const xGrid = d3.range(0, 75.5, 0.5);
    const bandwidth = 2.0;

    const maleDensity = computeScaledKDE(xGrid, maleAges, bandwidth);
    const femaleDensity = computeScaledKDE(xGrid, femaleAges, bandwidth);

    // 4. Définition des échelles X et Y
    const xScale = d3.scaleLinear()
      .domain([0, 75])
      .range([0, width]);

    const yScale = d3.scaleLinear()
      .domain([0, 17.5])
      .range([height, 0]);

    // 5. Lignes de grille horizontales (0, 5, 10, 15)
    svg.append('g')
      .attr('class', 'grid')
      .selectAll('line')
      .data([0, 5, 10, 15])
      .join('line')
      .attr('x1', 0)
      .attr('x2', width)
      .attr('y1', (d) => yScale(d))
      .attr('y2', (d) => yScale(d))
      .attr('stroke', '#e0e0e0')
      .attr('stroke-width', 1);

    // 6. Générateurs de surface (Area) et de contour (Line)
    const areaGenerator = d3.area()
      .curve(d3.curveBasis)
      .x((d) => xScale(d.age))
      .y0(height)
      .y1((d) => yScale(d.density));

    const lineGenerator = d3.line()
      .curve(d3.curveBasis)
      .x((d) => xScale(d.age))
      .y((d) => yScale(d.density));

    // 7. Tracé de la courbe 'male' (Bleu en arrière-plan)
    svg.append('path')
      .datum(maleDensity)
      .attr('fill', '#4A89BD')
      .attr('fill-opacity', 0.85)
      .attr('d', areaGenerator);

    svg.append('path')
      .datum(maleDensity)
      .attr('fill', 'none')
      .attr('stroke', '#1E466E')
      .attr('stroke-width', 1.5)
      .attr('d', lineGenerator);

    // 8. Tracé de la courbe 'female' (Orange/Brun superposé au premier plan)
    svg.append('path')
      .datum(femaleDensity)
      .attr('fill', '#D57A3E')
      .attr('fill-opacity', 0.75)
      .attr('d', areaGenerator);

    svg.append('path')
      .datum(femaleDensity)
      .attr('fill', 'none')
      .attr('stroke', '#783C14')
      .attr('stroke-width', 1.5)
      .attr('d', lineGenerator);

    // 9. Axe X : age (years)
    svg.append('g')
      .attr('transform', `translate(0, ${height})`)
      .call(
        d3.axisBottom(xScale)
          .tickValues([0, 20, 40, 60])
      )
      .attr('font-size', '12px');

    svg.append('text')
      .attr('x', width / 2)
      .attr('y', height + 42)
      .attr('text-anchor', 'middle')
      .attr('font-size', '14px')
      .text('age (years)');

    // 10. Axe Y : scaled density
    const yAxis = svg.append('g')
      .call(
        d3.axisLeft(yScale)
          .tickValues([0, 5, 10, 15])
      )
      .attr('font-size', '12px');

    yAxis.select('.domain').remove();

    svg.append('text')
      .attr('transform', 'rotate(-90)')
      .attr('x', -height / 2)
      .attr('y', -45)
      .attr('text-anchor', 'middle')
      .attr('font-size', '14px')
      .text('scaled density');

    // 11. Légende (gender : male / female)
    const legend = svg.append('g')
      .attr('transform', `translate(${width - 160}, 30)`);

    // Fond blanc pour masquer la grille derrière la légende
    legend.append('rect')
      .attr('x', -10)
      .attr('y', -20)
      .attr('width', 110)
      .attr('height', 75)
      .attr('fill', '#ffffff');

    legend.append('text')
      .attr('x', 0)
      .attr('y', -4)
      .attr('font-size', '14px')
      .text('gender');

    const categories = [
      { label: 'male', color: '#5A9BD4' },
      { label: 'female', color: '#E08B56' }
    ];

    categories.forEach((cat, i) => {
      const row = legend.append('g')
        .attr('transform', `translate(0, ${i * 22 + 8})`);

      row.append('rect')
        .attr('width', 18)
        .attr('height', 18)
        .attr('fill', cat.color);

      row.append('text')
        .attr('x', 26)
        .attr('y', 14)
        .attr('font-size', '13px')
        .text(cat.label);
    });

    // 12. Titre de la figure
    svg.append('text')
      .attr('x', width / 2)
      .attr('y', -20)
      .attr('text-anchor', 'middle')
      .attr('font-size', '17px')
      .attr('font-weight', 'bold')
      .text('Overlapping density plots of the ages of male and female Titanic passengers');

  }).catch((error) => {
    console.error('Erreur chargement titanic-data.csv:', error);
  });
};

const container = document.getElementById('container');
main(container);