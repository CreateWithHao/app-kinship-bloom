import { indexTree, kinship, makeSearch, pathTo, flowers, exportTree, savePerson } from './model.mjs';

const $ = id => document.getElementById(id);
const { d3, pinyinPro } = window;
const screen = d3.select('#tree');
const graph = screen.append('g');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const camera = d3.zoom().scaleExtent([.02, 3]).on('zoom', event => graph.attr('transform', event.transform));
screen.call(camera).on('dblclick.zoom', null);

const copy = {
  en: {
    tagline: 'Two names. One shared path.', open: 'Open existing JSON', demo: 'Play demo', search: 'Search a name or pinyin', find: 'Find',
    placeholder: 'e.g. Iris Wells', example: 'Demo family', fit: 'Fit', zoomIn: 'Zoom in', zoomOut: 'Zoom out', close: 'Close details', diagram: 'Family tree diagram',
    privacy: 'Demo data is fictional · Imported files stay in this browser', choose: 'Pick two people to see how they connect.',
    next: 'Now pick a second person.', tracing: 'Tracing the shared path…', connected: 'Shared ancestor: ', missing: 'No matching name.',
    noNote: 'No notes for this person.', generation: 'Generation ', badFile: 'Could not read this family-tree JSON.', loading: 'Loading the sample…',
    loadFailed: 'Could not load the demo. Serve this folder over HTTP or open a JSON file.',
    start: 'Start with one ancestor', startHint: 'Enter the earliest ancestor you know, then add children one at a time. No JSON file needed.',
    resume: 'Keep building your family tree', resumeHint: 'Continue adding or editing people. Download the JSON to save your tree and flower choice.',
    build: '＋ Create my family tree', continue: 'Continue editing my tree', flower: 'Flower', download: 'Download JSON',
    rapeseed: 'Rapeseed (default)', plum: 'Plum blossom', lotus: 'Lotus', viewTree: 'View tree', cancel: 'Cancel',
    editorTitle: 'Add your first ancestor', memberTitle: 'Add or edit family members', familyTitle: 'Tree name (optional)', member: 'Person to enter', parent: 'Parent in this tree',
    earliest: 'Earliest known ancestor', personName: 'Name', extra: 'Optional: aliases and notes', aliases: 'Aliases (separate with commas)', note: 'Notes',
    rootHint: 'A name is enough to start. After creating the tree, you can add the next person here.', memberHint: 'Choose someone already in the tree as the new person’s parent, or select an existing person to edit their details.',
    saveNote: 'This draft stays in this tab, not on a server. Download the JSON before leaving; open it later to continue.',
    rootButton: 'Create tree', addButton: 'Add person', editButton: 'Save changes', newPerson: '＋ Add a new person',
    entered: 'Entered: ', edited: 'Updated: ', unnamed: 'My family tree', downloadStarted: 'JSON download started.',
    replaceDraft: 'Replace your unsaved tree with this file? Cancel to keep it and download a copy first.',
    parentOf: 'Parent: ', ambiguous: 'More than one match. Choose the right person below.'
  },
  zh: {
    tagline: '两个名字，一条亲缘线。', open: '打开已有 JSON', demo: '播放演示', search: '搜索姓名或拼音', find: '查找',
    placeholder: '例如：吴悦棠 / wu yuetang', example: '选择演示家谱', fit: '适应画面', zoomIn: '放大', zoomOut: '缩小', close: '关闭详情', diagram: '家谱树图',
    privacy: '演示数据为虚构 · 导入的文件只在本浏览器读取', choose: '依次选择两个人，查看亲缘连线。',
    next: '再选择一位人物。', tracing: '正在点亮亲缘连线…', connected: '共同祖先：', missing: '未找到匹配姓名。',
    noNote: '暂无备注。', generation: '世代：', badFile: '无法读取该家谱 JSON。', loading: '正在加载演示…',
    loadFailed: '无法加载演示。请用本地 HTTP 服务打开，或导入 JSON 文件。',
    start: '从一位祖辈开始建家谱', startHint: '先填你知道的最早一位祖辈，再逐个添加后代。不需要准备 JSON 文件。',
    resume: '继续完善自己的家谱', resumeHint: '可以继续添加或修改人物。下载 JSON，就能保存家谱和所选花型。',
    build: '＋ 新建我的家谱', continue: '继续编辑我的家谱', flower: '花型', download: '下载 JSON',
    rapeseed: '油菜花（默认）', plum: '梅花', lotus: '莲花', viewTree: '查看家谱', cancel: '取消',
    editorTitle: '录入第一位祖辈', memberTitle: '添加或修改人物', familyTitle: '家谱名称（选填）', member: '要录入的人物', parent: '谱中的上一级',
    earliest: '已知最早的祖辈姓名', personName: '姓名', extra: '选填：别名和备注', aliases: '别名（用逗号分隔）', note: '备注',
    rootHint: '只填姓名就能开始。建好后，可以接着在这里添加下一位人物。', memberHint: '添加人物时，先选谱中已有的上一级；也可以选择已录入的人修改资料。',
    saveNote: '草稿只留在当前页面，不上传。离开前请下载 JSON，下次可打开文件继续录入。',
    rootButton: '建立家谱', addButton: '添加人物', editButton: '保存修改', newPerson: '＋ 添加新人物',
    entered: '已录入：', edited: '已更新：', unnamed: '我的家谱', downloadStarted: '已开始下载 JSON。',
    replaceDraft: '打开新文件会替换未保存的草稿。要先下载草稿，请选择取消。',
    parentOf: '上一级：', ambiguous: '有多个匹配，请在下方选择要找的人。'
  }
};
const params = new URLSearchParams(location.search);
const languageParam = params.get('lang');
let lang = languageParam === 'en' || languageParam === 'zh' ? languageParam : (navigator.language.startsWith('zh') ? 'zh' : 'en');
const t = key => copy[lang][key];

let tree, findNames, workingTree;
let workingUnsaved = false;
const samples = {};
let expanded = new Set(), selected = [], visible = [], routeNodes = [];
let version = 0, demoDataset = null;
let message = ['loading', ''];
function status(key, detail = '') {
  message = [key, detail];
  $('status').textContent = t(key) + detail;
}

function updateStart() {
  $('start-title').textContent = t(workingTree ? 'resume' : 'start');
  $('start-hint').textContent = t(workingTree ? 'resumeHint' : 'startHint');
  $('build').textContent = t(workingTree ? 'continue' : 'build');
}

function translate() {
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.querySelectorAll('[data-copy]').forEach(el => { el.textContent = t(el.dataset.copy); });
  document.querySelectorAll('[data-label]').forEach(el => el.setAttribute('aria-label', t(el.dataset.label)));
  $('search').placeholder = t('placeholder');
  $('language').textContent = lang === 'zh' ? 'English' : '简体中文';
  $('language').setAttribute('aria-label', lang === 'zh' ? 'Switch to English' : '切换至简体中文');
  updateStart();
  status(...message);
}

function showDataset(payload, example = null) {
  showTree(indexTree(payload), example);
}

function showTree(next, example = null) {
  const lookup = makeSearch(next.nodes.values(), name => pinyinPro.pinyin(name, { mode: 'surname', toneType: 'none', type: 'array' }));
  tree = next;
  findNames = lookup;
  demoDataset = example;
  if (example === null) workingTree = next;
  updateStart();
  $('flower').value = next.flower;
  $('flower-preview').src = flowers[next.flower];
  $('download').disabled = false;
  selected = [];
  expanded = new Set([...tree.nodes.values()].filter(person => tree.nodes.size <= 60 || person.depth < 2).map(person => person.id));
  $('tree-title').textContent = tree.title;
  $('search').value = '';
  $('results').hidden = true;
  $('profile').hidden = true;
  draw();
  fit(visible, 0);
  status('choose');
}

function curve({ source, target }) {
  const x = source.x, y = source.y, ex = target.x, ey = target.y;
  if (y === ey) return `M${x},${y} C${x},${y - 35} ${ex},${ey - 35} ${ex},${ey}`;
  const mid = y + (ey - y) * .47;
  return `M${x},${y - 7} C${x},${mid} ${ex},${mid} ${ex},${ey + 7}`;
}

function draw(route = null, animated = false) {
  version++;
  graph.selectAll('*').remove();
  const hierarchy = d3.hierarchy(tree.root, person => expanded.has(person.id) ? person.children : null);
  d3.tree().nodeSize([126, 124])(hierarchy);
  const rows = d3.group(hierarchy.descendants(), node => node.data.row);
  for (const [row, nodes] of rows) {
    nodes.sort((a, b) => a.x - b.x);
    nodes.forEach((node, i) => {
      node.y = -row * 124;
      if (i) node.x = Math.max(node.x, nodes[i - 1].x + 126);
    });
  }
  visible = hierarchy.descendants();
  const links = hierarchy.links();
  const order = new Map(route?.branches.flatMap(branch => branch.map((person, i) => [person.id, i])) ?? []);
  const depth = route ? Math.max(...route.branches.map(branch => branch.length)) : 0;
  routeNodes = route ? visible.filter(node => node.data === route.ancestor || selected.includes(node.data) || order.has(node.data.id)) : [];
  const step = depth ? Math.min(210, 1500 / depth) : 0;
  graph.append('g').selectAll('path').data(links).join('path')
    .attr('class', edge => !animated && order.has(edge.target.data.id) ? 'edge active' : 'edge').attr('d', curve);
  if (animated) {
    graph.append('g').style('--step', step + 'ms').selectAll('path')
      .data(links.filter(edge => order.has(edge.target.data.id))).join('path')
      .attr('class', 'trace').attr('d', curve).attr('pathLength', 1)
      .style('--delay', edge => (480 + order.get(edge.target.data.id) * step) + 'ms');
  }
  const points = graph.append('g').selectAll('g').data(visible).join('g')
    .attr('class', 'person').attr('data-id', d => d.data.id)
    .attr('transform', d => `translate(${d.x},${d.y})`)
    .classed('chosen', d => selected.includes(d.data));
  if (route) {
    const endpoints = points.filter(d => selected.includes(d.data))
      .classed('endpoint', true).classed('bloom', animated).style('--flower-start', (480 + step * depth) + 'ms');
    endpoints.append('image').attr('class', 'blossom').attr('href', flowers[tree.flower])
      .attr('x', -47).attr('y', -33).attr('width', 94).attr('height', 94);
  }
  points.append('circle').attr('class', 'node-dot')
    .classed('closed', d => d.data.children.length > 0 && !expanded.has(d.data.id))
    .attr('r', 6).on('click', (event, d) => {
      if (!d.data.children.length) return choose(d.data);
      if (expanded.has(d.data.id)) expanded.delete(d.data.id);
      else expanded.add(d.data.id);
      selected = [];
      $('profile').hidden = true;
      draw();
      fit(visible, reducedMotion.matches ? 0 : 240);
      status('choose');
    });
  points.append('text').attr('class', 'node-name').on('click', (event, d) => choose(d.data))
    .each(function (d) {
      const letters = Array.from(d.data.name);
      const length = letters.some(x => /\p{Script=Han}/u.test(x)) ? 7 : 14;
      for (let i = 0; i < letters.length; i += length) d3.select(this).append('tspan')
        .attr('x', 0).attr('y', 24 + (i / length) * 17).text(letters.slice(i, i + length).join(''));
    });
  points.append('text').attr('class', 'node-row')
    .attr('y', d => 30 + (Math.ceil(Array.from(d.data.name).length / (/\p{Script=Han}/u.test(d.data.name) ? 7 : 14)) - 1) * 17)
    .attr('dy', '1em').text(d => d.data.row + 1);
}

function fit(nodes, duration) {
  const el = screen.node();
  if (!nodes.length || !el.clientHeight || !el.clientWidth) return;
  const [x0, x1] = d3.extent(nodes, node => node.x);
  const [y0, y1] = d3.extent(nodes, node => node.y);
  const mobile = matchMedia('(max-width: 650px)').matches;
  const cardSpace = $('profile').hidden ? 0 : $('profile').offsetHeight + 12;
  const width = el.clientWidth;
  const height = el.clientHeight - (mobile ? cardSpace : 0);
  const scale = Math.min(1.12, width / (x1 - x0 + 145), height / (y1 - y0 + 120));
  const transform = d3.zoomIdentity.translate(width / 2 - (x0 + x1) * scale / 2,
    height / 2 - ((y0 + y1) / 2 + 13) * scale).scale(scale);
  screen.interrupt();
  if (duration) return screen.transition().duration(duration).call(camera.transform, transform);
  screen.call(camera.transform, transform);
}

function choose(person, withPerson = null) {
  $('results').hidden = true;
  $('profile').hidden = true;
  const previous = withPerson ?? selected.at(-1);
  selected = previous && previous !== person ? [previous, person] : [person];
  for (const endpoint of selected) for (const ancestor of pathTo(endpoint).slice(0, -1)) expanded.add(ancestor.id);
  const route = kinship(...selected);
  const animated = Boolean(route && !reducedMotion.matches);
  draw(route, animated);
  const stamp = version;
  const visiblePath = route ? routeNodes : visible.filter(node => node.data === person);
  const pending = animated ? graph.selectAll('.blossom').nodes().map(flower => new Promise(resolve => {
    flower.addEventListener('animationend', resolve, { once: true });
    flower.addEventListener('animationcancel', resolve, { once: true });
  })) : [];
  const zoom = fit(visiblePath, reducedMotion.matches ? 0 : 480);
  if (zoom) pending.push(zoom.end());
  status(route ? 'tracing' : 'next');
  const reveal = () => {
    if (stamp !== version) return;
    $('person-name').textContent = person.name;
    $('person-meta').textContent = person.aliases.length ? person.aliases.join(' · ') : t('generation') + (person.row + 1);
    $('person-note').textContent = person.note || t('noNote');
    $('profile').hidden = false;
    if (route) status('connected', route.ancestor.name);
    if (matchMedia('(max-width: 650px)').matches) fit(visiblePath, 0);
  };
  if (pending.length) Promise.allSettled(pending).then(reveal);
  else reveal();
}

function showResults() {
  const results = $('results');
  results.replaceChildren();
  results.hidden = !findNames || !$('search').value.trim();
  if (results.hidden) return;
  const matches = findNames($('search').value);
  if (!matches.length) { results.hidden = true; status('missing'); return; }
  for (const person of matches) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = person.name;
    const alt = document.createElement('small');
    alt.textContent = [person.aliases[0], t('generation') + (person.row + 1),
      person.parent && t('parentOf') + person.parent.name].filter(Boolean).join(' · ');
    button.append(alt);
    button.addEventListener('click', () => choose(person));
    results.append(button);
  }
}

$('search').addEventListener('input', event => { if (!event.isComposing) showResults(); });
$('search').addEventListener('compositionend', showResults);
$('search-form').addEventListener('submit', event => {
  event.preventDefault();
  const matches = findNames?.($('search').value, 2);
  if (matches?.length === 1) choose(matches[0]);
  else if (matches?.length > 1) { showResults(); status('ambiguous'); }
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || event.isComposing || $('editor').open || !tree) return;
  $('results').hidden = true;
  $('profile').hidden = true;
  selected = [];
  draw();
  status('choose');
});
document.addEventListener('click', event => { if (!event.target.closest('#search-form')) $('results').hidden = true; });
$('close').onclick = () => { $('profile').hidden = true; };
$('language').onclick = () => {
  lang = lang === 'en' ? 'zh' : 'en';
  translate();
  if (!$('profile').hidden && selected.length) {
    const person = selected.at(-1);
    $('person-meta').textContent = person.aliases.join(' · ') || t('generation') + (person.row + 1);
    $('person-note').textContent = person.note || t('noNote');
  }
};
$('demo').onclick = () => {
  const example = $('example').value;
  if (!samples[example]) return;
  if (demoDataset !== example) showDataset(samples[example], example);
  choose(tree.nodes.get('demo-east'), tree.nodes.get('demo-west'));
};
$('example').onchange = () => {
  const example = $('example').value;
  if (samples[example]) showDataset(samples[example], example);
};
$('flower').onchange = () => {
  if (!tree) return;
  tree.flower = $('flower').value;
  if (tree === workingTree) workingUnsaved = true;
  $('flower-preview').src = flowers[tree.flower];
  graph.selectAll('.blossom').attr('href', flowers[tree.flower]);
};

function download(target) {
  if (!target) return;
  const json = JSON.stringify(exportTree(target), null, 2) + '\n';
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = (target.title.replace(/[\\/:*?"<>|]/g, '-').trim().slice(0, 80) || 'family-tree') + '.json';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  if (target === workingTree) workingUnsaved = false;
  if ($('editor').open) $('editor-status').textContent = t('downloadStarted');
  else status('downloadStarted');
}
$('download').onclick = () => download(tree);
$('download-draft').onclick = () => download(workingTree);

function editorFields(id = '', parentId = null) {
  const draft = workingTree;
  $('title-row').hidden = Boolean(draft);
  $('member-row').hidden = !draft;
  $('parent-row').hidden = !draft || Boolean(id);
  $('view-tree').hidden = !draft;
  $('cancel-editor').hidden = Boolean(draft);
  $('download-draft').disabled = !draft;
  $('editor-title').textContent = t(draft ? 'memberTitle' : 'editorTitle');
  $('editor-hint').textContent = t(draft ? 'memberHint' : 'rootHint');
  $('name-label').textContent = t(draft ? 'personName' : 'earliest');
  $('save-person').textContent = t(draft ? (id ? 'editButton' : 'addButton') : 'rootButton');
  const options = [...(draft?.nodes.values() ?? [])].map(person =>
    [person.id, person.name + ' · ' + t('generation') + (person.row + 1) +
      (person.parent ? ' · ' + t('parentOf') + person.parent.name : '')]);
  $('member').replaceChildren(new Option(t('newPerson'), ''), ...options.map(([value, label]) => new Option(label, value)));
  $('member').value = id;
  $('parent').replaceChildren(...options.map(([value, label]) => new Option(label, value)));
  $('parent').value = parentId ?? draft?.root.id ?? '';
  const person = id ? draft.nodes.get(id) : null;
  $('member-name').value = person?.name ?? '';
  $('aliases').value = person?.aliases.join(', ') ?? '';
  $('note').value = person?.note ?? '';
}

$('build').onclick = () => {
  $('editor-status').textContent = '';
  editorFields();
  $('editor').showModal();
  (workingTree ? $('parent') : $('member-name')).focus();
};
$('member').onchange = () => editorFields($('member').value);
$('cancel-editor').onclick = () => $('editor').close();
$('view-tree').onclick = () => {
  if (workingTree && tree !== workingTree) showTree(workingTree);
  $('editor').close();
};
$('editor-form').onsubmit = event => {
  event.preventDefault();
  const name = $('member-name').value.trim();
  if (!name) return $('member-name').focus();
  const id = $('member').value, parentId = $('parent').value;
  const aliases = $('aliases').value.split(/[,，\n]/).map(value => value.trim()).filter(Boolean);
  const note = $('note').value.trim();
  if (!workingTree) {
    showDataset({ title: $('family-title').value.trim() || t('unnamed'), root: { id: 'root', name, aliases, note } });
  } else {
    showTree(savePerson(workingTree, { id, parentId, name, aliases, note }).tree);
  }
  workingUnsaved = true;
  $('editor-status').textContent = t(id ? 'edited' : 'entered') + name;
  editorFields('', parentId || null);
  $('member-name').focus();
};

$('open').onclick = () => $('json').click();
$('json').onchange = async () => {
  const file = $('json').files[0];
  if (!file) return;
  try {
    const incoming = indexTree(JSON.parse(await file.text()));
    if (workingUnsaved && !window.confirm(t('replaceDraft'))) return;
    showTree(incoming);
    workingUnsaved = false;
  }
  catch (error) { status('badFile', ' ' + error.message); }
  finally { $('json').value = ''; }
};
$('fit').onclick = () => fit(routeNodes.length ? routeNodes : visible, reducedMotion.matches ? 0 : 240);
$('larger').onclick = () => screen.call(camera.scaleBy, 1.25);
$('smaller').onclick = () => screen.call(camera.scaleBy, .8);
let initialSize = '';
new ResizeObserver(() => {
  const { clientWidth, clientHeight } = screen.node();
  const size = clientWidth + ':' + clientHeight;
  if (size === initialSize) return;
  initialSize = size;
  if (tree) fit(routeNodes.length ? routeNodes : visible, 0);
}).observe(screen.node());

translate();
$('language').disabled = false;
$('build').disabled = false;
$('open').disabled = false;
if (params.get('start') === '1') $('build').click();
$('example').value = lang;
const files = { en: './examples/family.en.json', zh: './examples/family.json' };
Promise.all(Object.entries(files).map(async ([key, url]) => {
  const response = await fetch(url);
  if (!response.ok) throw Error(response.status);
  samples[key] = await response.json();
})).then(() => {
    if (!tree) showDataset(samples[$('example').value], $('example').value);
    $('example').disabled = false;
    $('demo').disabled = false;
  })
  .catch(() => { if (!tree) status('loadFailed'); });
