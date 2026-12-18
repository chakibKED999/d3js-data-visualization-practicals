const UNKNOWN = 'Unknown';

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// pourcentage ; 2 décimales si < 1 % (sinon « 0.0 % »)
const pct = (part, whole) => {
  if (!whole) return '—';
  const v = (100 * part) / whole;
  return `${d3.format(v < 1 ? '.2f' : '.1f')(v)} %`;
};

// Texte raccourci avec « … » s'il ne tient pas dans la largeur disponible
const fitText = (text, width, charWidth = 6.2) => {
  const max = Math.floor((width - 8) / charWidth);
  if (max < 3) return '';
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
};


// 1. FONCTION RÉCURSIVE : transforme la Map imbriquée de d3.group

const mapToTree = (node, name = 'root') =>
  node instanceof Map
    ? { name, children: Array.from(node, ([key, value]) => mapToTree(value, key)) }
    : { name, value: node.length };


// 2. TREEMAP GÉNÉRALE : prend une hiérarchie d3 (root) déjà construite
const drawTreemap = (container, root, options = {}) => {
  const {
    width = 960,                  // taille de la zone du treemap
    height = 680,
    margin = { top: 46, right: 24, bottom: 56, left: 24 },
    levelNames = [],              // nom de chaque niveau (pour l'infobulle)
    showLabels = true,            // écrit les titres de groupes et noms des pays
    // palettes : niveaux 1 et 2 = teintes distinctes, niveau 3 = couleurs franches
    palettes = [
      d3.schemeTableau10,
      d3.schemeSet2,
      ['#f28e2b', '#4e79a7', '#edc948', '#76b7b2', '#59a14f', '#e15759', '#b07aa1', '#ff9da7', '#9c755f', '#bab0ac']
    ],
    fillOpacities = [0.10, 0.24, 0.92],            // opacité du remplissage par niveau
    frameColors = ['#222222', '#0d47a1', '#d50000'], // cadre au survol, par niveau
    unknownColor = '#c8c8c8',
    // espaces : entre frères (paddingInner) et à l'intérieur du parent (paddingOuter)
    gapBetweenYears = 16,
    gapBetweenRoasts = 8,
    gapBetweenCountries = 3
  } = options;

  const totalW = width + margin.left + margin.right;
  const totalH = height + margin.top + margin.bottom;

  // ----- SVG -----
  const svg = d3.select(container)
    .selectAll('svg')
    .data([null])
    .join('svg')
    .attr('width', totalW)
    .attr('height', totalH)
    .style('background', '#ffffff')
    .style('font-family', 'sans-serif');

  svg.selectAll('*').remove();

  svg.append('text')
    .attr('x', totalW / 2)
    .attr('y', 26)
    .attr('text-anchor', 'middle')
    .attr('font-size', '18px')
    .attr('font-weight', 'bold')
    .attr('fill', '#222222')
    .text('Coffee Reviews Treemap (Year → Roast → Country)');

  const layer = svg.append('g').attr('transform', `translate(${margin.left}, ${margin.top})`);
  const frameLayer = svg.append('g').attr('transform', `translate(${margin.left}, ${margin.top})`);

  // ----- d3.treemap : calcule x0, y0, x1, y1 de chaque noeud -----
  d3.treemap()
    .size([width, height])
    .round(true)
    .paddingInner((d) => (d.depth === 0 ? gapBetweenYears : d.depth === 1 ? gapBetweenRoasts : gapBetweenCountries))
    .paddingOuter((d) => (d.depth === 1 ? 8 : d.depth === 2 ? 4 : 0))
    .paddingTop((d) => (d.depth === 1 ? 24 : d.depth === 2 ? 18 : 0))(root);

  // ----- une échelle de couleur par niveau -----
  // domaine trié par total décroissant : le plus gros (ex. United States) prend la 1re couleur
  const colorScales = d3.range(1, root.height + 1).map((depth) => {
    const totals = d3.rollups(
      root.descendants().filter((d) => d.depth === depth),
      (nodes) => d3.sum(nodes, (n) => n.value),
      (n) => n.data.name
    ).sort((a, b) => b[1] - a[1]);
    return d3.scaleOrdinal().domain(totals.map((t) => t[0])).range(palettes[depth - 1] || d3.schemeTableau10);
  });
  const fillOf = (d) =>
    d.data.name === UNKNOWN ? unknownColor : colorScales[d.depth - 1](d.data.name);

  // ----- infobulle sombre (ajoutée au <body> : positions en coordonnées de page) -----
  const tooltip = d3.select('body')
    .selectAll('div.treemap-tooltip')
    .data([null])
    .join('div')
    .attr('class', 'treemap-tooltip')
    .style('position', 'absolute')
    .style('visibility', 'hidden')
    .style('background', 'rgba(30, 30, 30, 0.92)')
    .style('color', '#ffffff')
    .style('padding', '8px 10px')
    .style('border-radius', '4px')
    .style('font-family', 'sans-serif')
    .style('font-size', '12px')
    .style('line-height', '1.5')
    .style('pointer-events', 'none')
    .style('z-index', '10');

  // cadre de survol : un seul rectangle vide, déplacé sur le noeud survolé
  const frame = frameLayer.append('rect')
    .attr('fill', 'none')
    .attr('stroke-width', 2.5)
    .style('pointer-events', 'none')
    .style('visibility', 'hidden');

  const moveTip = (event) => {
    const tipWidth = tooltip.node().offsetWidth;
    const left = event.pageX + 16 + tipWidth > window.innerWidth + window.scrollX
      ? event.pageX - tipWidth - 16
      : event.pageX + 16;
    tooltip.style('left', `${left}px`).style('top', `${event.pageY + 18}px`);
  };

  const showTip = (event, node) => {
    const path = node.ancestors().reverse().slice(1);          // sans la racine : année, roast, pays
    const lines = path.map((a) => {
      const level = levelNames[a.depth - 1] || `Niveau ${a.depth}`;
      const parentLabel = a.parent.depth === 0 ? 'du total' : `de ${esc(a.parent.data.name)}`;
      return (
        `<div><span style="display:inline-block;width:10px;height:10px;margin-right:6px;` +
        `background:${fillOf(a)};border:1px solid #fff"></span>` +
        `${esc(level)} : <b>${esc(a.data.name)}</b> — ${a.value} (${pct(a.value, a.parent.value)} ${parentLabel})</div>`
      );
    });
    lines.push(`<div style="margin-top:4px;border-top:1px solid #777;padding-top:4px">` +
      `Part du total : <b>${pct(node.value, root.value)}</b></div>`);

    tooltip.style('visibility', 'visible').html(lines.join(''));

    frame
      .attr('x', node.x0)
      .attr('y', node.y0)
      .attr('width', Math.max(0, node.x1 - node.x0))
      .attr('height', Math.max(0, node.y1 - node.y0))
      .attr('stroke', frameColors[node.depth - 1] || '#222222')
      .style('visibility', 'visible');

    moveTip(event);
  };

  const hideTip = () => {
    tooltip.style('visibility', 'hidden');
    frame.style('visibility', 'hidden');
  };

  // ----- FONCTION RÉCURSIVE de dessin : un rectangle par noeud, puis on boucle sur les enfants -----
  const drawNode = (node) => {
    if (node.depth > 0) {
      const w = node.x1 - node.x0;
      const h = node.y1 - node.y0;
      const isLeaf = !node.children;

      if (w > 0.5 && h > 0.5) {                                  // on ignore les rectangles vides
        const color = fillOf(node);

        layer.append('rect')
          .attr('x', node.x0)
          .attr('y', node.y0)
          .attr('width', w)
          .attr('height', h)
          .attr('fill', color)
          .attr('fill-opacity', fillOpacities[node.depth - 1] ?? 1)
          .attr('stroke', isLeaf ? 'none' : color)              // parents : fin trait de la couleur du niveau
          .attr('stroke-opacity', 0.35)
          .attr('stroke-width', 1)
          .style('cursor', 'pointer')
          .on('mouseover', (event) => showTip(event, node))
          .on('mousemove', moveTip)
          .on('mouseout', hideTip);

        // Étiquettes des niveaux (Année, Roast, Pays)
        if (showLabels) {
          if (node.depth === 1 && w >= 42 && h >= 28) {
            layer.append('text')
              .attr('x', node.x0 + 8)
              .attr('y', node.y0 + 16)
              .attr('font-size', '12px')
              .attr('font-weight', 'bold')
              .attr('fill', '#222222')
              .style('pointer-events', 'none')
              .text(`${node.data.name} (${node.value})`);
          } else if (node.depth === 2 && w >= 55 && h >= 22) {
            const roastLabel = fitText(node.data.name, w, 5.5);
            if (roastLabel) {
              layer.append('text')
                .attr('x', node.x0 + 5)
                .attr('y', node.y0 + 13)
                .attr('font-size', '10px')
                .attr('font-weight', 'bold')
                .attr('fill', '#333333')
                .style('pointer-events', 'none')
                .text(roastLabel);
            }
          } else if (isLeaf && h >= 18) {
            const text = fitText(node.data.name, w);
            if (text) {
              layer.append('text')
                .attr('x', node.x0 + 4)
                .attr('y', node.y0 + 13)
                .attr('font-size', '10px')
                .attr('fill', '#111111')
                .style('pointer-events', 'none')
                .text(text);
            }
          }
        }
      }
    }

    (node.children || []).forEach((child) => drawNode(child));   // récursion
  };

  drawNode(root);

  // Légende des pays les plus fréquents (niveau 3) en bas
  if (colorScales[2]) {
    const topCountries = colorScales[2].domain().slice(0, 7);
    const legend = svg.append('g')
      .attr('transform', `translate(${margin.left}, ${margin.top + height + 24})`);
    legend.append('text')
      .attr('x', 0)
      .attr('y', 4)
      .attr('font-size', '12px')
      .attr('font-weight', 'bold')
      .attr('fill', '#333333')
      .text('Top countries:');
    let xOff = 96;
    topCountries.forEach((country) => {
      const stepW = Math.max(70, country.length * 6.5 + 26);
      if (xOff + stepW > width) return;
      const item = legend.append('g').attr('transform', `translate(${xOff}, -6)`);
      item.append('rect')
        .attr('width', 12)
        .attr('height', 12)
        .attr('rx', 2)
        .attr('fill', colorScales[2](country));
      item.append('text')
        .attr('x', 16)
        .attr('y', 10)
        .attr('font-size', '11px')
        .attr('fill', '#333333')
        .text(country);
      xOff += stepW;
    });
  }
};

//  3. PARTIE DATASET : coffee_analysis.csv

const clean = (value) => {
  const s = value == null ? '' : String(value).trim();
  return s === '' ? UNKNOWN : s;
};

// "November 2017" -> "2017"  (la regex est plus sûre que new Date('November 2017'))
const getYear = (reviewDate) => {
  const m = /\b(\d{4})\b/.exec(reviewDate || '');
  return m ? m[1] : UNKNOWN;
};

const showError = (container, message) => {
  console.error(message);
  d3.select(container)
    .selectAll('div.error')
    .data([null])
    .join('div')
    .attr('class', 'error')
    .style('color', '#b00020')
    .style('font-family', 'sans-serif')
    .style('padding', '12px')
    .text(message);
};

const main = (container) => {
  d3.csv('./coffee_analysis.csv').then((raw) => {
    // lignes nettoyées : les 3 variables utiles, valeurs manquantes -> 'Unknown'
    const rows = raw.map((d) => ({
      year: getYear(d.review_date),     // niveau 1 : année de review_date
      roast: clean(d.roast),            // niveau 2
      country: clean(d.loc_country)     // niveau 3
    }));

    // ---- d3.group : regroupe en 3 niveaux (Map dans Map dans Map) ----
    const grouped = d3.group(
      rows,
      (d) => d.year,
      (d) => d.roast,
      (d) => d.country
    );

    // ---- d3.hierarchy : la Map est d'abord convertie en { name, children } (récursif) ----
    const root = d3.hierarchy(mapToTree(grouped))
      .sum((d) => d.value || 0)                    // feuille = nombre de reviews, parents = somme
      .sort((a, b) => b.value - a.value);          // plus gros rectangles en premier

    console.log('Total de reviews :', root.value, '| feuilles :', root.leaves().length);

    // ---- treemap générale ----
    drawTreemap(container, root, {
      levelNames: ['Année', 'Roast', 'Pays']
    });
  }).catch((error) => {
    showError(container, `Erreur : ${error.message} (coffee_analysis.csv doit être servi par un serveur local)`);
  });
};

const container = document.getElementById('container');
main(container);