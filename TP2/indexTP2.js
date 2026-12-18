const main = (container) => {
  const margin = { top: 40, right: 40, bottom: 60, left: 120 };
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

  d3.select(container).select('svg').style('background', '#f9f9fc');

  d3.csv('./titanic-data.csv', (row) => ({
    pclass: `Class ${row.Pclass}`,
    age: Number(row.Age)
  })).then((data) => {
    // Filtrer les âges valides et regrouper par classe pour calculer la moyenne
    const validData = data.filter(d => !isNaN(d.age) && d.age > 0);
    
    // Groupement par classe
    const nested = d3.rollups(
      validData,
      v => d3.mean(v, d => d.age),
      d => d.pclass
    );

    const dataset = nested.map(([pclass, meanAge]) => ({
      place: pclass,
      population: +meanAge.toFixed(1) // On réutilise la structure de variable 'population' pour l'échelle
    })).sort((a, b) => b.population - a.population);

    const xScale = d3.scaleLinear()
      .domain([0, d3.max(dataset, (d) => d.population)])
      .nice()
      .range([0, width]);

    const yScale = d3.scaleBand()
      .domain(dataset.map(d => d.place))
      .range([0, height])
      .padding(0.3);

    svg.append('g')
      .attr('transform', `translate(0, ${height})`)
      .call(d3.axisBottom(xScale).ticks(6))
      .attr('font-size', '12px');

    svg.append('text')
      .attr('x', width / 2)
      .attr('y', height + 40)
      .attr('text-anchor', 'middle')
      .attr('font-weight', 'bold')
      .text('Âge Moyen (Ans)');

    svg.append('g')
      .call(d3.axisLeft(yScale))
      .attr('font-size', '12px')
      .selectAll('text')
      .attr('fill', '#333');

    svg.selectAll('.bar')
      .data(dataset)
      .join('rect')
      .attr('class', 'bar')
      .attr('x', 0)
      .attr('y', d => yScale(d.place))
      .attr('width', d => xScale(d.population))
      .attr('height', yScale.bandwidth())
      .attr('fill', '#287c7a');

    svg.append('text')
      .attr('x', width / 2)
      .attr('y', -15)
      .attr('text-anchor', 'middle')
      .attr('font-size', '18px')
      .attr('font-weight', 'bold')
      .text('Âge Moyen des Passagers du Titanic par Classe');

  }).catch((error) => {
    console.error('Erreur chargement titanic-data.csv:', error);
  });
}

const container = document.getElementById('container');
main(container);