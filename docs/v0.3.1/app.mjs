import { indexTree, kinship, relationship, makeSearch, flowers, exportTree, savePerson, addRelatedPerson, removePerson, linkParent, unlinkParent } from './model.mjs';
import { copy } from './copy.mjs';
import { paintCard } from './card.mjs';

const $ = id => document.getElementById(id);
const { d3, pinyinPro } = window;
const params = new URLSearchParams(location.search);
const inputs = [$('search'), $('search-b')];
const screen = d3.select('#tree');
const graph = screen.append('g');
const phone = matchMedia('(max-width:760px)');
const narrow = matchMedia('(max-width:1280px)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const camera = d3.zoom().scaleExtent([.01, 4]).on('zoom', event => graph.attr('transform', event.transform));
screen.call(camera).on('dblclick.zoom', null);

let zh = params.get('lang') !== 'en' && (params.get('lang') === 'zh' || navigator.language.startsWith('zh'));
const t = key => copy[key][zh ? 0 : 1];
const lang = () => zh ? 'zh' : 'en';
const samples = {};
let tree, workingTree, findNames, demoDataset, workingUnsaved = false;
let selected = [], visible = [], routeNodes = [], route, expanded = new Set();
let version = 0, waiting = false, demoTimer, profilePerson, stories = [], page = 0;
let position = 0, message = 'loading';

function status(key) {
  message = key;
  $('status').textContent = t(key);
}

function translate() {
  document.documentElement.lang = zh ? 'zh-CN' : 'en';
  document.querySelectorAll('[data-copy]').forEach(el => { el.textContent = t(el.dataset.copy); });
  document.querySelectorAll('[data-label]').forEach(el => {
    el.setAttribute('aria-label', t(el.dataset.label));
    el.title = t(el.dataset.label);
  });
  for (const input of ['story','source','question']) $(input).placeholder = t(input + 'Hint');
  $('lang-label').textContent = zh ? 'EN' : '中文';
  $('language').setAttribute('aria-label', zh ? 'Switch to English' : '切换到简体中文');
  inputs[0].placeholder = t(narrow.matches ? 'shortFirst' : 'firstHint');
  inputs[1].placeholder = t(narrow.matches ? 'shortSecond' : 'secondHint');
  $('build').setAttribute('aria-label',t('build'));
  $('build-label').textContent = t('build');
  status(message);
  if (!tree) return;
  syncToolbar();
  updatePanel();
  if (!$('results').hidden) showResults();
}

const backgrounds = [...document.querySelectorAll('.backdrop [data-bloom]')];
const currentBackground = () => backgrounds.find(image => image.dataset.bloom === tree.flower);
function syncBackground() {
  for (const image of backgrounds) {
    image.hidden = !$('photo').hidden || image.dataset.bloom !== $('flower').value;
  }
}

function syncToolbar() {
  const count = tree.nodes.size, gens = new Set([...tree.nodes.values()].map(p => p.row)).size;
  $('example').value = demoDataset ?? 'mine';
  $('example').querySelector('[value="mine"]').disabled = !workingTree;
  $('tree-title').textContent = demoDataset ? t({zh:'wu',en:'wells',branches:'branches'}[demoDataset]) : tree.title || t('mine');
  $('stats').textContent = (zh ? gens + ' 代 · ' + count + ' 人' : gens + ' gen · ' + count + (count === 1 ? ' person' : ' people')) +
    (demoDataset ? '  ·  ' + t('fictional') : '');
  $('build-label').textContent = t(!workingTree ? 'build' : demoDataset ? 'resume' : 'manage');
  $('build').setAttribute('aria-label',$('build-label').textContent);
  $('build').title = $('build-label').textContent;
  $('flower').value = tree.flower;
  syncBackground();
  $('flower-preview').src = flowers[tree.flower];
  $('flower-label').textContent = t(tree.flower);
  $('download').disabled = false;
  $('privacy').textContent = t(!demoDataset ? 'local' : workingUnsaved ? 'draftHeld' : 'privacy');
  $('download').querySelector('span').textContent = t(demoDataset ? 'sampleFile' : 'download');
  $('download').title = $('download').querySelector('span').textContent;
  $('download').setAttribute('aria-label',$('download').title);
  graph.selectAll('.node-action').attr('aria-label', node => t('manage') + ' · ' + node.data.name);
  graph.selectAll('.node-row').text(node => generation(node.data));
}

function showTree(next, sample = null) {
  tree = next;
  findNames = makeSearch(tree.nodes.values(), name => pinyinPro.pinyin(name, { mode:'surname', toneType:'none', type:'array' }));
  demoDataset = sample;
  if (!sample) workingTree = next;
  expanded = new Set([...tree.nodes.values()].filter(person => tree.nodes.size <= 60 || person.depth < 2).map(p => p.id));
  stories = [...tree.nodes.values()].filter(person => person.story || person.question || person.provisional);
  page = 0;
  syncToolbar();
  reset();
  if (!demoDataset) status('nodeHint');
}

function curve({ source, target }) {
  const x = source.x, y = source.y, ex = target.x, ey = target.y;
  if (y === ey) return 'M' + x + ',' + y + ' c0,-95 ' + (ex-x) + ',-95 ' + (ex-x) + ',0';
  const mid = (y + ey) / 2;
  return 'M' + x + ',' + (y-28) + ' C' + x + ',' + (mid-14) + ' ' + ex + ',' + (mid+14) + ' ' + ex + ',' + (ey+28);
}

function layout() {
  const pedigree = tree.kind === 'pedigree';
  const root = pedigree ? { children: [...tree.nodes.values()].filter(person => !person.parent) } : tree.root;
  const hierarchy = d3.hierarchy(root, person => pedigree
    ? person.children.filter(child => person === root || child.parent === person)
    : expanded.has(person.id) ? person.children : null);
  const compact = screen.node().clientWidth < 600;
  const spacing = compact ? 139 : tree.nodes.size > 15 ? 144 : 152;
  d3.tree().nodeSize([spacing, 1]).separation((a,b) => a.parent === b.parent ? 1 : compact ? 1.08 : 1.3)(hierarchy);
  const nodes = pedigree ? hierarchy.descendants().slice(1) : hierarchy.descendants();
  const positions = new Map(nodes.map(node => [node.data, node]));
  const rows = d3.group(nodes, node => node.data.row);
  // Empty generation numbers in old files must not push the drawing off screen.
  [...rows].sort(([a], [b]) => a - b).forEach(([,line], i) => {
    for (const node of line) {
      node.y = -i * (compact ? 115 : 127);
      if (node.data.parents.length === 2) node.x = d3.mean(node.data.parents, parent => positions.get(parent).x);
    }
    line.sort((a,b) => a.x - b.x);
    // Keep siblings centered between their two recorded parents.
    const siblings = d3.group(line.filter(n => n.data.parents.length === 2),
      n => JSON.stringify(n.data.parents.map(p => p.id).sort()));
    for (const group of siblings.values()) {
      group.forEach((node,j) => { node.x += (j - (group.length-1)/2) * spacing; });
    }
    if (compact && line.length >= 4 && !pedigree) {
      const center = (line[0].x + line.at(-1).x)/2;
      line.forEach((node,j) => { node.x = center + (j - (line.length - 1)/2) * spacing; });
    }
    for (let i = 1; i < line.length; i++) line[i].x = Math.max(line[i].x, line[i - 1].x + spacing);
  });
  return { nodes, links: nodes.flatMap(target => target.data.parents.flatMap(parent => {
    const source = positions.get(parent);
    return source ? [{ source, target }] : [];
  })) };
}

const edgeKey = (parent, child) => JSON.stringify([parent.id, child.id]);
function interactive(group, label, callback) {
  group.attr('role','button').attr('tabindex',0).attr('aria-label', label)
    .on('click', (event,d) => callback(d.data)).on('keydown', (event,d) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        callback(d.data);
      }
    });
}

function draw(animated = false) {
  version++;
  graph.selectAll('*').remove();
  screen.classed('compact', screen.node().clientWidth < 600);
  const { nodes, links } = layout();
  visible = nodes;
  const order = new Map(route?.branches.flatMap(branch => branch.map((person,i) => [edgeKey(branch[i-1] ?? route.ancestor, person), i])) ?? []);
  const linkStep = edge => order.get(edgeKey(edge.source.data, edge.target.data));
  const depth = route ? Math.max(...route.branches.map(branch => branch.length)) : 0;
  const pathNodes = new Set(route && [route.ancestor, ...route.branches.flat()]);
  routeNodes = route ? visible.filter(node => pathNodes.has(node.data)) : [];
  const step = depth ? Math.min(250, 1500/depth) : 0;
  graph.append('g').selectAll('path').data(links).join('path')
    .attr('class', edge => !animated && linkStep(edge) !== undefined ? 'edge active' : 'edge').attr('d', curve);
  if (animated) {
    graph.append('g').style('--step', step + 'ms').selectAll('path')
      .data(links.filter(edge => linkStep(edge) !== undefined)).join('path')
      .attr('class', 'trace').attr('d', curve).attr('pathLength', 1)
      .style('--delay', edge => (320 + linkStep(edge) * step) + 'ms');
  }
  const points = graph.append('g').selectAll('g').data(nodes).join('g')
    .attr('class', 'person').attr('data-id', d => d.data.id)
    .attr('transform', d => 'translate(' + d.x + ',' + d.y + ')')
    .classed('root', d => !d.data.parents.length)
    .classed('pending', d => d.data.provisional)
    .classed('chosen', d => selected.includes(d.data))
    .classed('on-path', d => pathNodes.has(d.data));
  const tile = points.append('g').attr('class','tile');
  interactive(tile, d => d.data.name, inspect);
  tile.append('rect').attr('class','paper').attr('x',-59).attr('y',-29).attr('width',118).attr('height',58).attr('rx',10);
  tile.append('rect').attr('class','rule').attr('x',-55).attr('y',-25).attr('width',110).attr('height',50).attr('rx',7);
  if (route) {
    const endpoints = tile.filter(d => selected.includes(d.data))
      .classed('endpoint', true).classed('bloom', animated).style('--flower-start', (320 + step * depth) + 'ms');
    endpoints.append('image').attr('class', 'blossom').attr('href', flowers[tree.flower])
      .attr('x', -58).attr('y', -59).attr('width', 116).attr('height', 116);
  }
  const crowns = tile.filter(d => !d.data.parents.length && !(route && selected.includes(d.data)));
  crowns.append('image').attr('class','crest').attr('href', flowers[tree.flower]).attr('width',34).attr('height',34).attr('x',-17).attr('y',20);
  const compact = screen.node().clientWidth < 600;
  tile.append('text').attr('class','node-name').each(function(d) {
    const words = d.data.name.split(/\s+/);
    const wrap = compact && words.length > 1 && !d.data.provisional;
    const lines = wrap ? [words.shift(),words.join(' ')] : [d.data.name];
    if (wrap) this.parentNode.classList.add('two-lines');
    lines.forEach((line,i) => {
      const label = d3.select(this).append('tspan').attr('x',0).attr('y',wrap ? i*22-4 : -1).text(line);
      const width = label.node().getComputedTextLength();
      if (width <= 103) return;
      if (width > 145) {
        const chars = Array.from(line).slice(0,14);
        do { label.text(chars.join('') + '…'); chars.pop(); }
        while (chars.length && label.node().getComputedTextLength() > 133);
      }
      label.attr('textLength',101).attr('lengthAdjust','spacingAndGlyphs');
    });
  });
  tile.append('text').attr('class','node-row').attr('y',18).text(d => generation(d.data));
  tile.append('title').text(d => d.data.name);
  const stems = points.filter(d => (d.children?.length || d.data.children.length && tree.kind) && !selected.includes(d.data));
  stems.append('path').attr('class','leaf').attr('d','M0 -31 Q-4 -48 -20 -45Q-16 -31 0 -31 M0 -31 Q5 -47 18 -44 Q14 -32 0 -31');
  if (!demoDataset) {
    const action = points.append('g').attr('class','node-action').attr('transform','translate(54,-22)');
    interactive(action, d => t('manage') + ' · ' + d.data.name, openRelations);
    action.append('circle').attr('r',15);
    action.append('text').attr('dy','.32em').text('+');
  }
  if (!tree.kind) {
    const fold = points.filter(d => d.data.children.length && (!expanded.has(d.data.id) || tree.nodes.size > 60))
      .append('g').attr('class','node-action').attr('transform','translate(-54,-22)');
    interactive(fold, d => d.data.name + ' ±', toggleBranch);
    fold.append('circle').attr('r',15);
    fold.append('text').attr('dy','.32em').text(d => expanded.has(d.data.id) ? '−' : '+');
  }
}

function toggleBranch(person) {
  if (waiting) return;
  stopDemo();
  if (expanded.has(person.id)) {
    for (const p of selected) for (let a = p.parent; a; a = a.parent) if (a === person) return;
    expanded.delete(person.id);
  } else expanded.add(person.id);
  draw();
  fit(visible);
}

function focusNodes() {
  if (tree.nodes.size <= 15 || !selected.length) return visible;
  return route ? routeNodes : visible.filter(n => selected.includes(n.data));
}

function fit(nodes, duration = 0) {
  const { clientWidth: width, clientHeight: height } = screen.node();
  if (!nodes.length || !width || !height) return;
  const [x0,x1] = d3.extent(nodes, d => d.x), [y0,y1] = d3.extent(nodes, d => d.y);
  // Leave room for the zoom controls when the bottom generation spans the canvas.
  const viewHeight = height - (width < 480 || nodes.some(n => n.y === y1 && n.x > (x0+x1)/2) ? 62 : 0);
  const scale = Math.min(1.34, width / (x1-x0 + (width < 600 ? 152 : 184)), viewHeight / (y1-y0 + 133));
  const transform = d3.zoomIdentity.translate(width/2-(x0+x1)*scale/2, viewHeight/2-(y0+y1)*scale/2).scale(scale);
  screen.interrupt();
  if (duration && !reducedMotion.matches) screen.transition().duration(duration).call(camera.transform,transform);
  else screen.call(camera.transform,transform);
}

function generation(person) {
  if (person.provisional) return t('waiting');
  return zh ? '第' + (person.row+1) + '代' : 'Gen ' + (person.row+1);
}
function parentCaption(p) {
  return p.parents.length ? t('parentOf') + ' · ' + p.parents.map(x => x.name).join(' / ') : '';
}
function caption(p) {
  return [p.name, generation(p), parentCaption(p), p.aliases[0]].filter(Boolean).join(' · ');
}

function familyTerm(from, to) {
  return tree.terms.find(term => term.from === from.id && term.to === to.id)?.label ?? '';
}
function updatePanel() {
  $('demo').hidden = !demoDataset || !!route;
  $('profile').hidden = !profilePerson || waiting;
  $('connection').hidden = !route || waiting;
  $('memories').hidden = waiting || !!profilePerson || !!selected.length || !stories.length;
  if (!$('memories').hidden) {
    const person = stories[page], link = $('story-link');
    $('page').textContent = (page+1) + ' / ' + stories.length;
    $('prev').disabled = $('next').disabled = stories.length === 1;
    link.querySelector('b').textContent = person.name;
    link.querySelector('span').textContent = person.story || person.question || t('waiting');
  }
  if (!$('connection').hidden) {
    const { ancestor, branches, choices } = route;
    const [a,b] = branches.map(branch => branch.length);
    $('relation').textContent = relationship(route, lang());
    $('summary').textContent = !a || !b
      ? zh ? '从' + (a ? ' A ' : ' B ') + '回溯 ' + (a+b) + ' 代，就是' + ancestor.name + '。'
        : ancestor.name + ' is ' + (a+b) + ((a+b) === 1 ? ' generation' : ' generations') + ' earlier than ' + (a ? 'A.' : 'B.')
      : zh ? 'A 回溯 ' + a + ' 代，B 回溯 ' + b + ' 代，都能找到' + ancestor.name + '。'
        : 'Count back ' + a + (a === 1 ? ' generation' : ' generations') + ' from A and ' + b + ' from B to reach ' + ancestor.name + '.';
    $('ancestor-choice').hidden = choices.length < 2;
    $('ancestor').replaceChildren(...choices.map(p => new Option(caption(p),p.id)));
    $('ancestor').value = ancestor.id;
    $('paths').replaceChildren();
    branches.forEach((branch,i) => {
      const line = document.createElement('p');
      const tag = document.createElement('b');
      tag.textContent = i ? 'B' : 'A';
      line.append(tag);
      [ancestor,...branch].forEach((person,j,chain) => {
        if (j) {
          const role = person.parentRoles?.[person.parents.indexOf(chain[j-1])];
          if (role && role !== 'parent') line.append(' (' + t(role) + ')');
          line.append(' → ');
        }
        const link = document.createElement('button');
        link.textContent = person.name;
        link.onclick = () => inspect(person);
        line.append(link);
      });
      $('paths').append(line);
    });
    $('nickname').hidden = !!demoDataset;
    const terms = selected.map((person,i) => {
      const other = selected[1-i], term = familyTerm(person,other);
      if (!term) return '';
      return zh ? person.name + '叫' + other.name + '“' + term + '”' : person.name + ' calls ' + other.name + ' “' + term + '”';
    }).filter(Boolean);
    $('familiar').textContent = terms.join(' · ');
    $('familiar').hidden = !terms.length;
  }
  if (!$('profile').hidden) {
    const person = profilePerson;
    $('person-name').textContent = person.name;
    $('person-meta').textContent = [generation(person),...person.aliases,parentCaption(person)].filter(Boolean).join(' · ');
    $('details').replaceChildren();
    for (const key of ['story','source','question','note']) {
      if (!person[key]) continue;
      const label = document.createElement('small'), value = document.createElement('p');
      label.textContent = t(key);
      value.textContent = person[key];
      $('details').append(label,value);
    }
    if (!$('details').childElementCount) $('details').textContent = t('empty');
    $('use-person').hidden = selected.length === 1 && selected[0] === person;
    $('use-person').textContent = t(selected.length === 1 ? 'useB' : 'useA');
    $('manage').hidden = $('edit').hidden = !!demoDataset;
    $('manage').onclick = () => openRelations(person);
    $('edit').onclick = () => openEditor('edit',person);
  }
}
function inspect(person) {
  if (waiting) return;
  stopDemo();
  if (document.body.classList.contains('focused')) setFocus(false);
  profilePerson = person;
  updatePanel();
  graph.selectAll('.person').classed('viewed', d => person === d.data);
  $('profile').scrollIntoView({ block:'nearest' });
}

$('story-link').onclick = () => inspect(stories[page]);
$('prev').onclick = () => { page = (page + stories.length - 1) % stories.length; updatePanel(); };
$('next').onclick = () => { page = (page + 1) % stories.length; updatePanel(); };
$('close').onclick = () => {
  profilePerson = null;
  graph.selectAll('.person').classed('viewed',false);
  updatePanel();
};
$('use-person').onclick = () => {
  choose(profilePerson, selected.length === 1 ? 1 : 0);
  if (phone.matches) document.querySelector('.search-area').scrollIntoView({block:'start'});
};

function syncInputs() {
  inputs.forEach((input,i) => {
    input.value = selected[i]?.name ?? '';
    input.parentElement.classList.toggle('filled',!!selected[i]);
  });
  inputs[1].disabled = !selected[0];
  $('results').hidden = true;
}
function reset() {
  stopDemo();
  selected = [];
  position = 0;
  waiting = false;
  route = profilePerson = null;
  syncInputs();
  updatePanel();
  draw();
  fit(visible);
  status('choose');
}

function choose(person, index) {
  if (index && selected[0] === person) {
    status('repeated');
    return;
  }
  stopDemo();
  selected = index ? [selected[0],person] : [person];
  if (!tree.kind) for (const end of selected) {
    for (let p = end.parent; p; p = p.parent) expanded.add(p.id);
  }
  syncInputs();
  compare();
}

function compare(via) {
  profilePerson = null;
  route = kinship(selected[0], selected[1], via);
  waiting = !!route && !reducedMotion.matches;
  draw(waiting);
  updatePanel();
  const stamp = version;
  fit(focusNodes(), 320);
  if (!route) {
    const bothParents = selected.length === 2 && selected[0].children.some(p => p.parents.includes(selected[1]));
    status(selected.length === 1 ? 'next' : bothParents ? 'sharedChild' : 'noAncestor');
    return;
  }
  status('tracing');
  const reveal = () => {
    if (stamp !== version) return;
    waiting = false;
    profilePerson = selected[1];
    updatePanel();
    status('connected');
  };
  if (!waiting) return reveal();
  const flowersDone = graph.selectAll('.blossom').nodes().map(flower => new Promise(resolve => {
    flower.addEventListener('animationend',resolve,{once:true});
    flower.addEventListener('animationcancel',resolve,{once:true});
  }));
  Promise.all(flowersDone).then(reveal);
}

function matches() {
  if (!findNames) return [];
  const query = inputs[position].value.trim();
  return (query ? findNames(query, tree.nodes.size) : [...tree.nodes.values()])
    .filter(p => !position || p !== selected[0]);
}
function showResults(target) {
  const results = $('results'), people = matches();
  results.replaceChildren();
  results.hidden = false;
  results.classList.toggle('second', !!position);
  if (!people.length) {
    const hint = document.createElement('p');
    hint.textContent = position && tree.nodes.size === 1 ? t('nodeHint') : t('missing');
    results.append(hint);
    return;
  }
  const names = d3.rollup(people, group => group.length, person => caption(person));
  for (const person of people.slice(0, 80)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = person.name;
    if (person === target) button.classList.add('demo-target');
    const alt = document.createElement('small');
    alt.textContent = [generation(person), parentCaption(person), person.aliases[0],
      names.get(caption(person)) > 1 ? 'ID ' + person.id : ''].filter(Boolean).join(' · ');
    button.append(alt);
    button.onclick = () => { choose(person,position); if (selected.length === 1) inputs[1].focus(); };
    results.append(button);
  }
}
inputs.forEach((input,i) => {
  input.onfocus = () => {
    stopDemo();
    position = i;
    input.select();
    showResults();
  };
  input.onclick = () => { stopDemo(); position = i; showResults(); };
  input.oninput = event => {
    stopDemo();
    position = i;
    const query = input.value;
    if (selected[i]) {
      if (i) choose(selected[0],0);
      else reset();
      position = i;
      input.value = query;
    }
    if (!event.isComposing) showResults();
  };
  input.oncompositionend = () => showResults();
  input.onkeydown = event => {
    if (event.isComposing) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if ($('results').hidden) showResults();
      $('results').querySelector('button')?.focus();
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      const people = matches();
      if (people.length === 1) {
        choose(people[0],i);
        if (!i) inputs[1].focus();
        else input.blur();
      } else { showResults(); status(people.length ? 'ambiguous' : 'missing'); }
    }
  };
});
$('search-form').onsubmit = event => event.preventDefault();
$('results').onkeydown = event => {
  if (['ArrowDown','ArrowUp'].includes(event.key)) {
    event.preventDefault();
    if (event.key === 'ArrowDown') event.target.nextElementSibling?.focus();
    else (event.target.previousElementSibling ?? inputs[position]).focus();
  }
};
document.addEventListener('click', e => {
  if (!e.target.closest('#search-form') && !demoTimer) $('results').hidden = true;
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || e.isComposing || document.querySelector('dialog[open]') || !tree) return;
  if (!$('results').hidden && !demoTimer) $('results').hidden = true;
  else if (document.body.classList.contains('focused')) setFocus(false);
  else reset();
});
$('reset').onclick = () => { if (tree) reset(); };
$('ancestor').onchange = () => compare(tree.nodes.get($('ancestor').value));
$('replay').onclick = () => compare(route.ancestor);
$('language').onclick = () => {
  zh = !zh;
  if (demoDataset && demoDataset !== 'branches' && !selected.length && !profilePerson && !demoTimer && samples[lang()]) showTree(indexTree(samples[lang()]),lang());
  translate();
};

function stopDemo() {
  if (!demoTimer) return;
  clearTimeout(demoTimer);
  demoTimer = null;
  syncInputs();
}

$('demo').onclick = () => {
  reset();
  const first = tree.nodes.get('demo-west'), second = tree.nodes.get('demo-east');
  function preview(person,i,callback) {
    position = i;
    inputs[i].value = person.name;
    showResults(person);
    demoTimer = setTimeout(callback, 950);
  }
  preview(first,0, () => {
    choose(first,0);
    demoTimer = setTimeout(() => preview(second,1, () => choose(second,1)), 650);
  });
};
$('example').onchange = () => {
  const choice = $('example').value;
  if (choice === 'mine') showTree(workingTree);
  else showTree(indexTree(samples[choice]),choice);
};
$('flower').onchange = () => {
  if (!tree) return;
  tree.flower = $('flower').value;
  if (tree === workingTree) workingUnsaved = true;
  syncToolbar();
  graph.selectAll('.blossom,.crest').attr('href',flowers[tree.flower]);
};

let operation, anchor, managing;
function updateStartChoice() {
  $('editor-hint').textContent = t($('start-self').checked ? 'selfHint' : 'rootHint');
}
$('start-choice').onchange = updateStartChoice;
const fields = ['note','story','source','question'];
function openEditor(action, person) {
  stopDemo();
  operation = action;
  anchor = person;
  const fresh = action === 'new', edit = action === 'edit', adding = !fresh && !edit;
  const parent = action === 'parent';
  $('editor-form').reset();
  $('editor-status').textContent = '';
  $('editor-title').textContent = fresh ? t('build') : edit ? t('edit') : person.name + ' · ' + t(parent ? 'addParent' : 'addChild');
  $('start-choice').hidden = $('title-row').hidden = !fresh;
  $('editor-hint').hidden = !fresh;
  if (fresh) updateStartChoice();
  $('parent-role-row').hidden = !adding;
  $('existing-row').hidden = true;
  $('existing').replaceChildren(new Option(t('newPerson'), ''));
  if (adding) {
    $('role-label').textContent = parent ? zh ? '这位家长的身份' : 'Role of this parent'
      : zh ? person.name + '与子女的关系' : person.name + '’s role as parent';
    const candidates = [...tree.nodes.values()].filter(p => p !== person && !(parent ? person.parents : person.children).includes(p));
    $('existing-row').hidden = !candidates.length;
    for (const p of candidates) $('existing').add(new Option(caption(p),p.id));
  }
  updateExisting();
  $('extra').open = edit;
  $('save-person').textContent = t(fresh ? 'saveNew' : edit ? 'save' : 'add');
  if (edit) {
    $('member-name').value = person.name;
    $('aliases').value = person.aliases.join(', ');
    $('provisional').checked = !!person.provisional;
    fields.forEach(key => $(key).value = person[key] ?? '');
  }
  $('editor').showModal();
  $('member-name').focus({preventScroll:true});
  $('editor').scrollTop = 0;
}
function updateExisting() {
  $('fields').hidden = $('member-name').disabled = !!$('existing').value;
  $('editor-status').textContent = '';
}
$('existing').onchange = updateExisting;
$('cancel-editor').onclick = () => {
  $('editor').close();
  if (['child','parent'].includes(operation)) openRelations(anchor);
};
$('build').onclick = () => {
  if (!workingTree) openEditor('new');
  else if (tree !== workingTree) showTree(workingTree);
  else openRelations(profilePerson ?? selected.at(-1) ?? tree.root);
};

$('editor-form').onsubmit = e => {
  e.preventDefault();
  const name = $('member-name').value.trim(), existing = $('existing').value;
  if (!name && !existing) return $('member-name').focus();
  const info = { name, aliases: $('aliases').value.split(/[,，\n]/).map(x => x.trim()).filter(Boolean),
    parentRole: $('parent-role').value, provisional: $('provisional').checked };
  fields.forEach(key => info[key] = $(key).value.trim());
  let next;
  if (operation === 'new') {
    next = indexTree({ title: $('family-title').value.trim() || t('mine'), focusId:'root', people:[{id:'root',...info}] });
  } else if (operation === 'edit') {
    next = savePerson(tree,{id:anchor.id,...info}).tree;
  } else if (existing) {
    try {
      next = operation === 'parent' ? linkParent(tree,anchor.id,existing,info.parentRole)
        : linkParent(tree,existing,anchor.id,info.parentRole);
    } catch {
      $('editor-status').textContent = t('invalidLink');
      return;
    }
  } else next = addRelatedPerson(tree,anchor.id,operation,info).tree;
  workingUnsaved = true;
  $('editor').close();
  showTree(next);
  if (operation === 'edit') inspect(next.nodes.get(anchor.id));
  else if (operation === 'new') openRelations(next.root);
  else openRelations(next.nodes.get(anchor.id));
};

function openRelations(person) {
  stopDemo();
  managing = person;
  $('relations-title').textContent = person.name + ' · ' + t('manage');
  $('add-parent').disabled = person.parents.length >= 2;
  $('add-parent').textContent = t(person.parents.length >= 2 ? 'parentLimit' : 'addParent');
  $('relationships').hidden = false;
  $('delete-confirmation').hidden = true;
  for (const group of ['parents','children']) {
    const list = $(group + '-list');
    list.replaceChildren();
    for (const relative of person[group]) {
      const row = document.createElement('li');
      const name = document.createElement('button');
      const [child,parent] = group === 'parents' ? [person,relative] : [relative,person];
      const role = child.parentRoles?.[child.parents.indexOf(parent)];
      name.textContent = relative.name + (group === 'parents' && role ? ' · ' + t(role) : '') + ' ›';
      name.onclick = () => openRelations(relative);
      const unlink = document.createElement('button');
      unlink.textContent = t('unlink');
      unlink.onclick = () => confirmChange(child,parent);
      row.append(name,unlink);
      list.append(row);
    }
  }
  if (!$('relations').open) $('relations').showModal();
  $('relations').scrollTop = 0;
}

function confirmChange(person, parent) {
  $('relationships').hidden = true;
  $('delete-confirmation').hidden = false;
  $('delete-question').textContent = parent ? parent.name + ' → ' + person.name :
    zh ? '要删除“' + person.name + '”吗？' : 'Delete ' + person.name + '?';
  $('delete-warning').textContent = t(parent ? 'unlinkWarning' : tree.nodes.size > 1 ? 'deleteWarning' : 'deleteWarningLast');
  $('confirm-delete').textContent = t(parent ? 'unlink' : 'deleteSelf');
  $('cancel-delete').focus();
  $('confirm-delete').onclick = () => {
    const next = parent ? unlinkParent(tree,person.id,parent.id) : removePerson(tree,person.id);
    $('relations').close();
    workingUnsaved = !!next;
    if (next) {
      showTree(next);
      if (parent) openRelations(next.nodes.get(managing.id));
    } else {
      workingTree = null;
      if (samples[lang()]) showTree(indexTree(samples[lang()]), lang());
      else {
        tree = findNames = null;
        version++;
        waiting = false;
        graph.selectAll('*').remove();
        $('connection').hidden = $('profile').hidden = $('memories').hidden = true;
        $('stats').textContent = $('tree-title').textContent = '';
        $('download').disabled = true;
        $('build-label').textContent = t('build');
        selected = [];
        syncInputs();
        status('loadFailed');
      }
    }
  };
}

for (const [id, action] of [['add-parent','parent'],['add-child','child'],['edit-current','edit']]) {
  $(id).onclick = () => { $('relations').close(); openEditor(action,managing); };
}
$('delete-self').onclick = () => confirmChange(managing);
$('cancel-delete').onclick = () => openRelations(managing);
$('close-relations').onclick = () => $('relations').close();

$('nickname').onclick = () => {
  selected.forEach((person,i) => {
    const other = selected[1-i], side = i ? 'b' : 'a';
    $('call-' + side).textContent = zh ? person.name + '怎么称呼' + other.name + '？'
      : 'What does ' + person.name + ' call ' + other.name + '?';
    $('term-' + side).value = familyTerm(person,other);
  });
  $('terms').showModal();
};
$('cancel-terms').onclick = () => $('terms').close();
$('terms-form').onsubmit = event => {
  event.preventDefault();
  selected.forEach((p,i) => {
    const from = p.id, to = selected[1-i].id, label = $(i ? 'term-b' : 'term-a').value.trim();
    tree.terms = tree.terms.filter(term => term.from !== from || term.to !== to);
    if (label) tree.terms.push({from,to,label});
  });
  workingUnsaved = true;
  $('terms').close();
  updatePanel();
};

function saveBlob(blob,name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url),30000);
}
function previewCard() {
  // Only built-in illustrations belong on the card, even with a custom photo.
  paintCard($('card'),route,lang(),$('with-names').checked,currentBackground(),$('flower-preview'));
  $('save-card').href = $('card').toDataURL('image/png');
}
$('share').onclick = async () => {
  const current = route, flower = tree.flower;
  await Promise.allSettled([currentBackground().decode(), $('flower-preview').decode()]);
  if (current !== route || flower !== tree.flower || $('share-dialog').open) return;
  $('with-names').checked = false;
  previewCard();
  $('share-dialog').showModal();
};
$('with-names').onchange = previewCard;
$('share-dialog').onclose = () => { $('save-card').href = '#'; };
$('cancel-share').onclick = () => $('share-dialog').close();
$('download').onclick = () => {
  const json = JSON.stringify(exportTree(tree),null,2) + '\n';
  const name = tree.title.replace(/[\\/:*?"<>|]/g,'-').trim().slice(0,80) || 'family-tree';
  saveBlob(new Blob([json],{type:'application/json'}),name + '-v0.3.1.json');
  if (tree === workingTree) workingUnsaved = false;
  status('downloadStarted');
};
window.addEventListener('beforeunload', e => {
  if (!workingUnsaved) return;
  e.preventDefault();
  e.returnValue = true;
});
$('open').onclick = () => $('json').click();
$('json').onchange = async () => {
  const file = $('json').files[0];
  if (!file) return;
  try {
    const incoming = indexTree(JSON.parse(await file.text()));
    if (workingUnsaved && !window.confirm(t('replaceDraft'))) return;
    workingUnsaved = false;
    showTree(incoming);
  } catch { status('badFile'); }
  finally { $('json').value = ''; }
};
function setFocus(active) {
  document.body.classList.toggle('focused', active);
  const button = $('focus-tree');
  button.dataset.label = active ? 'exitFocus' : 'focusTree';
  button.setAttribute('aria-pressed', active);
  button.title = t(button.dataset.label);
  button.setAttribute('aria-label', button.title);
}
$('focus-tree').onclick = () => setFocus(!document.body.classList.contains('focused'));

const photo = $('photo');
$('background').onclick = () => {
  $('photo-error').hidden = true;
  $('restore-photo').disabled = photo.hidden;
  $('backdrop-dialog').showModal();
};
$('close-backdrop').onclick = () => $('backdrop-dialog').close();
$('pick-photo').onclick = () => $('photo-file').click();
function changePhoto(url) {
  if (!photo.hidden) URL.revokeObjectURL(photo.src);
  if (url) photo.src = url;
  else photo.removeAttribute('src');
  photo.hidden = !url;
  syncBackground();
  $('backdrop-dialog').close();
}
$('restore-photo').onclick = () => changePhoto(null);
$('photo-file').onchange = async event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  $('pick-photo').disabled = true;
  const url = URL.createObjectURL(file);
  try {
    if (!['image/jpeg','image/png','image/webp'].includes(file.type)) throw Error();
    const candidate = new Image();
    candidate.src = url;
    await candidate.decode();
    if ($('backdrop-dialog').open) changePhoto(url);
    else URL.revokeObjectURL(url);
  } catch {
    URL.revokeObjectURL(url);
    $('photo-error').hidden = false;
  } finally { $('pick-photo').disabled = false; }
};

$('fit').onclick = () => fit(visible,240);
$('larger').onclick = () => screen.call(camera.scaleBy,1.25);
$('smaller').onclick = () => screen.call(camera.scaleBy,.8);
narrow.addEventListener('change', translate);
new ResizeObserver(() => {
  if (!tree) return;
  if (screen.classed('compact') !== (screen.node().clientWidth < 600)) {
    waiting = false;
    draw();
    if (route) { profilePerson = selected[1]; status('connected'); }
    updatePanel();
  }
  fit(focusNodes());
}).observe(screen.node());

translate();
if (params.get('start') === '1') openEditor('new');
const files = { en:'./examples/family.en.json', zh:'./examples/family.json', branches:'./examples/family.branches.json' };
Promise.all(Object.entries(files).map(async ([key,url]) => {
  if (window.bloomSamples) samples[key] = window.bloomSamples[key];
  else {
    const response = await fetch(url);
    if (!response.ok) throw Error(response.status);
    samples[key] = await response.json();
  }
})).then(() => {
  const initial = params.get('sample') === 'branches' ? 'branches' : lang();
  if (!tree) showTree(indexTree(samples[initial]),initial);
  $('example').disabled = $('demo').disabled = false;
}).catch(() => { if (!tree) status('loadFailed'); });
