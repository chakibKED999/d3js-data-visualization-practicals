
const main = (container) => {
  const margin = { top: 40, right: 160, bottom: 65, left: 75 };
  const width = 960 - margin.left - margin.right;
  const height = 540 - margin.top - margin.bottom;

  // 1. Conteneur SVG principal
  const svg = d3.select(container)
    .selectAll('svg')
    .data([null])
    .join('svg')
    .attr('width', width + margin.left + margin.right)
    .attr('height', height + margin.top + margin.bottom)
    .style('background', '#ffffff')
    .style('font-family', 'sans-serif');

  const g = svg.selectAll('g.plot-area')
    .data([null])
    .join('g')
    .attr('class', 'plot-area')
    .attr('transform', `translate(${margin.left},${margin.top})`);

  const tooltip = d3.select(container)
    .selectAll('.bubble-tooltip')
    .data([null])
    .join('div')
    .attr('class', 'bubble-tooltip')
    .style('position', 'absolute')
    .style('visibility', 'hidden')
    .style('background', 'rgba(40, 40, 40, 0.9)')
    .style('color', '#ffffff')
    .style('padding', '8px 12px')
    .style('border-radius', '5px')
    .style('font-size', '12px')
    .style('pointer-events', 'none')
    .style('z-index', '10');

  d3.csv('./abalone.csv', (row) => ({
    sex: row.Sex ? row.Sex.trim() : null,
    length: Number(row.Length),
    diameter: Number(row.Diameter),
    height: Number(row.Height),
    wholeWeight: Number(row.Whole_weight),
    rings: Number(row.Rings)
  })).then((data) => {
    // Écarter la dernière ligne vide (NaN) présente à la fin de abalone.csv
    const validData = data.filter(
      (d) => d.sex && !isNaN(d.length) && !isNaN(d.height) && !isNaN(d.wholeWeight)
    );

    // Échantillon des 100 premières lignes (identique à la projection du cours)
    // Remplacer par `validData` si vous souhaitez afficher les 4 177 lignes
    const dataset = validData.slice(0, 100);

    // 4. Définition des échelles (X, Y, Taille, Couleur)
    const xScale = d3.scaleLinear()
      .domain(d3.extent(dataset, (d) => d.length))
      .nice()
      .range([0, width]);

    const yScale = d3.scaleLinear()
      .domain(d3.extent(dataset, (d) => d.height))
      .nice()
      .range([height, 0]);

    // scaleSqrt garantit que l'AIRE du cercle est proportionnelle au poids
    const sizeScale = d3.scaleSqrt()
      .domain([0, d3.max(validData, (d) => d.wholeWeight)])
      .range([2, 22]);

    const sexCategories = ['M', 'F', 'I'];
    const colorScale = d3.scaleOrdinal()
      .domain(sexCategories)
      .range(['#76b7b2', '#edc949', '#8cd17d']);

    // 5. Axe X (Length) et Axe Y (Height)
    g.append('g')
      .attr('transform', `translate(0, ${height})`)
      .call(d3.axisBottom(xScale).ticks(10))
      .attr('font-size', '12px');

    g.append('text')
      .attr('x', width / 2)
      .attr('y', height + 45)
      .attr('text-anchor', 'middle')
      .attr('font-size', '15px')
      .attr('fill', '#333333')
      .text('Length');

    g.append('g')
      .call(d3.axisLeft(yScale).ticks(8))
      .attr('font-size', '12px');

    g.append('text')
      .attr('transform', 'rotate(-90)')
      .attr('x', -height / 2)
      .attr('y', -50)
      .attr('text-anchor', 'middle')
      .attr('font-size', '15px')
      .attr('fill', '#333333')
      .text('Height');

    // 6. Tracé des bulles (triées des plus grandes aux plus petites pour éviter de masquer les petites)
    const sortedDataset = [...dataset].sort((a, b) => b.wholeWeight - a.wholeWeight);

    g.selectAll('circle.bubble')
      .data(sortedDataset)
      .join('circle')
      .attr('class', 'bubble')
      .attr('cx', (d) => xScale(d.length))
      .attr('cy', (d) => yScale(d.height))
      .attr('r', (d) => sizeScale(d.wholeWeight))
      .attr('fill', (d) => colorScale(d.sex))
      .attr('fill-opacity', 0.65)
      .attr('stroke', (d) => d3.color(colorScale(d.sex)).darker(0.6))
      .attr('stroke-width', 1)
      .style('cursor', 'pointer')
      .on('mouseover', function (event, d) {
        d3.select(this)
          .attr('fill-opacity', 0.95)
          .attr('stroke', '#222222')
          .attr('stroke-width', 2);

        tooltip
          .style('visibility', 'visible')
          .html(
            `<strong>Sex : ${d.sex}</strong><br/>` +
            `Length : ${d.length}<br/>` +
            `Height : ${d.height}<br/>` +
            `Whole weight : ${d.wholeWeight}<br/>` +
            `Rings : ${d.rings}`
          );
      })
      .on('mousemove', (event) => {
        tooltip
          .style('top', `${event.pageY - 45}px`)
          .style('left', `${event.pageX + 15}px`);
      })
      .on('mouseout', function (event, d) {
        d3.select(this)
          .attr('fill-opacity', 0.65)
          .attr('stroke', d3.color(colorScale(d.sex)).darker(0.6))
          .attr('stroke-width', 1);

        tooltip.style('visibility', 'hidden');
      });

    g.append('text')
      .attr('x', width / 2)
      .attr('y', -14)
      .attr('text-anchor', 'middle')
      .attr('font-size', '17px')
      .attr('font-weight', 'bold')
      .attr('fill', '#222222')
      .text('Abalone: Height vs. Length (colored by Sex, sized by Whole Weight)');

    // 7. Légende des couleurs à droite (Sex : M, F, I)
    const colorLegend = g.append('g')
      .attr('transform', `translate(${width + 35}, ${height * 0.30})`);

    colorLegend.append('text')
      .attr('x', 0)
      .attr('y', -12)
      .attr('font-size', '13px')
      .attr('font-weight', 'bold')
      .attr('fill', '#222222')
      .text('Sex');

    sexCategories.forEach((sex, i) => {
      const row = colorLegend.append('g')
        .attr('transform', `translate(0, ${i * 22})`);

      row.append('rect')
        .attr('width', 14)
        .attr('height', 14)
        .attr('rx', 2)
        .attr('fill', colorScale(sex))
        .attr('fill-opacity', 0.8)
        .attr('stroke', d3.color(colorScale(sex)).darker(0.6));

      row.append('text')
        .attr('x', 22)
        .attr('y', 12)
        .attr('font-size', '13px')
        .attr('fill', '#333333')
        .text(sex);
    });

    // 8. Légende des tailles en bas à droite (3 cercles gris)
    const sizeValues = [0.1, 1.0, 2.5];
    const sizeLegend = g.append('g')
      .attr('transform', `translate(${width + 50}, ${height * 0.58})`);

    sizeLegend.append('text')
      .attr('x', -15)
      .attr('y', -6)
      .attr('font-size', '13px')
      .attr('font-weight', 'bold')
      .attr('fill', '#222222')
      .text('Whole weight');

    let currentY = 0;
    sizeValues.forEach((val) => {
      const r = sizeScale(val);
      currentY += r + 8;

      sizeLegend.append('circle')
        .attr('cx', 0)
        .attr('cy', currentY)
        .attr('r', r)
        .attr('fill', '#b0b0b0')
        .attr('fill-opacity', 0.65)
        .attr('stroke', '#888888');

      sizeLegend.append('text')
        .attr('x', 30)
        .attr('y', currentY + 4)
        .attr('font-size', '12px')
        .attr('fill', '#555555')
        .text(val.toFixed(1));

      currentY += r + 6;
    });

  }).catch((error) => {
    console.error('Erreur chargement abalone.csv:', error);
  });
};

const container = document.getElementById('container');
main(container);
