const main = (container) => {
  d3.csv('./us-cities.csv', (row) => ({
    place: row.place,
    population: Number(row.population)
  })).then((data) => {
    const dataset = data.sort((a, b) => b.population - a.population);
    const width = 960;
    const rowHeight = 24;
    const top = 40;
    const height = top + dataset.length * rowHeight + 12;
    
    const barStart = 345;
    const barWidth = width - barStart - 95;

    const x = d3.scaleLinear()
      .domain([0, d3.max(dataset, (d) => d.population)])
      .nice()
      .range([0, barWidth]);

    const svg = d3.select(container)
      .selectAll('svg')
      .data([null])
      .join('svg')
      .attr('width', width)
      .attr('height', height + 36)
      .attr('viewBox', `0 0 ${width} ${height + 36}`)
      .style('max-width', '100%')
      .style('height', 'auto')
      .style('font-family', 'sans-serif');

    svg.append('text')
      .attr('x', 12)
      .attr('y', 25)
      .attr('font-size', 18)
      .attr('font-weight', 'bold')
      .text('US Cities by Population');

    const rows = svg.selectAll('g.city')
      .data(dataset)
      .join('g')
      .attr('class', 'city')
      .attr('transform', (d, i) => `translate(0, ${top + i * rowHeight})`);

    rows.append('text')
      .attr('x', barStart - 12)
      .attr('y', 16)
      .attr('text-anchor', 'end')
      .attr('font-size', 12)
      .attr('fill', '#222')
      .text((d) => d.place);

    rows.append('rect')
      .attr('x', barStart)
      .attr('y', 4)
      .attr('width', (d) => x(d.population))
      .attr('height', 15)
      .attr('fill', '#287c7a');

    rows.append('text')
      .attr('x', (d) => barStart + x(d.population) + 6)
      .attr('y', 16)
      .attr('font-size', 11)
      .attr('fill', '#222')
      .text((d) => d3.format(',')(d.population));

    svg.append('g')
      .attr('transform', `translate(${barStart}, ${height})`)
      .call(d3.axisBottom(x).ticks(6).tickFormat(d3.format('.2s')))
      .attr('font-size', 11);
  }).catch((error) => {
    console.error('Could not load us-cities.csv:', error);
    d3.select(container).text('Could not load us-cities.csv.');
  });
}

const container = document.getElementById('container');
main(container);