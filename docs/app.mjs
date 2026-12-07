import { indexTree, kinship, makeSearch, flowers, exportTree, savePerson, addRelatedPerson, removePerson } from './model.mjs';
import { importCsv, describeCsvError } from './csv.mjs';

const $ = id => document.getElementById(id);
const { d3, pinyinPro } = window;
const screen = d3.select('#tree');
const graph = screen.append('g');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const camera = d3.zoom().scaleExtent([.02, 3]).on('zoom', event => graph.attr('transform', event.transform));
screen.call(camera).on('dblclick.zoom', null);

const copy = {
  en: {
    tagline: 'Two names. One shared path.', open: 'Open CSV / JSON', demo: 'Play demo', search: 'Search a name or pinyin', find: 'Find',
    template: 'Download CSV template', csvHelp: 'One person per row in Excel, Google Sheets, or Numbers—link parents by ID (e.g. P1), save as CSV UTF-8, and import locally.',
    badCsv: 'Could not import CSV.', csvLoaded: 'CSV imported. People: ', needCsv: 'Save the spreadsheet as CSV UTF-8 and open that file.',
    placeholder: 'e.g. Iris Wells', example: 'Demo family', fit: 'Fit', zoomIn: 'Zoom in', zoomOut: 'Zoom out', close: 'Close details', diagram: 'Family tree diagram',
    privacy: 'Sample data is fictional · Your family tree stays 100% in this browser', choose: 'Search two names in turn to watch their shared path bloom.',
    next: 'First name set—now search a second person to connect.', tracing: 'Tracing the shared path…', connected: 'Shared ancestor: ', missing: 'No matching name.',
    demoFirst: '1/3 · Search and select: ', demoSecond: '2/3 · Search and select: ',
    demoSelected: 'Selected the first result: ', demoLink: '3/3 · Two results selected. Connecting: ',
    noNote: 'No notes for this person.', generation: 'Generation ', badFile: 'Could not read this family-tree JSON.', loading: 'Loading the sample…',
    loadFailed: 'Could not load the demo. Serve this folder over HTTP or open a CSV or JSON file.',
    start: 'Start your family tree', startHint: 'Begin with yourself or an elder, or import a CSV spreadsheet to grow your family tree in one step.',
    resume: 'Keep building your family tree', resumeHint: 'Use ± beside a name to manage that person and their relatives. Download JSON to keep your changes.',
    build: '＋ Create my family tree', continue: 'Continue editing my tree', flower: 'Flower', download: 'Download JSON',
    rapeseed: 'Rapeseed (default)', plum: 'Plum blossom', lotus: 'Lotus', viewTree: 'View tree', cancel: 'Cancel',
    editorTitle: 'Create my family tree', startChoice: 'Who would you like to start with?', fromSelf: 'Start with myself', fromAncestor: 'Start with an ancestor',
    selfName: 'Your name', memberTitle: 'Add or edit family members', familyTitle: 'Tree name (optional)', member: 'Add or edit person', parent: 'Parent in this tree',
    earliest: 'Earliest known ancestor', personName: 'Name', extra: 'Optional: aliases and notes', aliases: 'Aliases (separate with commas)', note: 'Notes',
    selfHint: 'After creating your node, tap ± to add one parent who shares your surname. Repeat on that parent’s node to add an ancestor.',
    rootHint: 'Enter the earliest ancestor you know. Add descendants next.', memberHint: 'Choose someone already in the tree as the new person’s parent, or select an existing person to edit their details.',
    saveNote: 'This draft stays in this tab, not on a server. Download the JSON before leaving; open it later to continue.',
    rootButton: 'Create tree', addButton: 'Add person', editButton: 'Save changes', newPerson: '＋ Add a new person',
    entered: 'Entered: ', edited: 'Updated: ', unnamed: 'My family tree', downloadStarted: 'JSON download started.',
    replaceDraft: 'Replace your unsaved tree with this file? Cancel to keep it and download a copy first.',
    parentOf: 'Parent(s): ', ambiguous: 'More than one match. Choose the right person below.', noAncestor: 'No shared ancestor is recorded for these two people.',
    nodeAction: 'Manage relatives of ', relationTitle: 'Manage node: ', parents: 'Parent in this tree', children: 'Children', done: 'Done',
    addParent: '＋ Add a parent', addChild: '＋ Add a child', addParentFor: 'Add a parent of ', addChildFor: 'Add a child of ',
    parentRole: 'Relationship', chooseParentRole: 'Choose father or mother', father: 'Father', mother: 'Mother',
    sameSurname: 'Choose the parent who shares this person’s surname.',
    parentLimit: 'One parent is already recorded.', legacyParents: 'This older file already contains multiple parents.',
    deleteNode: 'Delete', deleteSelf: 'Delete this node', deleteQuestion: name => `Delete ${name}?`,
    deleteWarning: 'Only this person and their connections will be removed. Everyone else will stay in the tree.',
    deleteWarningLast: 'This is the last person in the tree. Deleting this node returns you to the start screen.',
    confirmDelete: 'Delete this person', deleted: 'Deleted: ', nodeHint: 'Use the ± button by this person’s name to add relatives.'
  },
  zh: {
    tagline: '两个名字，一条亲缘线。', open: '导入 CSV / JSON', demo: '播放演示', search: '搜索姓名或拼音', find: '查找',
    template: '下载 CSV 模板', csvHelp: '每人一行，用 Excel、WPS 或 Numbers 填好（上级填编号如 P1，不填姓名），另存为 CSV UTF-8 后导入，文件只留在本机浏览器。',
    badCsv: 'CSV 导入失败。', csvLoaded: '已导入 CSV，人物数：', needCsv: '请将电子表格另存为 CSV UTF-8，再选中导出的文件。',
    placeholder: '例如：吴悦棠 / wu yuetang', example: '选择演示家谱', fit: '适应画面', zoomIn: '放大', zoomOut: '缩小', close: '关闭详情', diagram: '家谱树图',
    privacy: '样例人物均为虚构 · 你的家谱只留存在本机浏览器，永不上传', choose: '依次搜出两位家人的名字并选中，看枝脉从共同先人处一路开花。',
    next: '已选定第一位，再搜第二位家人看看你们怎么相连。', tracing: '正在点亮亲缘连线…', connected: '共同祖先：', missing: '未找到匹配姓名。',
    demoFirst: '1/3 · 搜索并选中：', demoSecond: '2/3 · 搜索并选中：',
    demoSelected: '已选中第一条搜索结果：', demoLink: '3/3 · 两条搜索结果已选中，自动连线：',
    noNote: '暂无备注。', generation: '世代：', badFile: '无法读取该家谱 JSON。', loading: '正在加载演示…',
    loadFailed: '无法加载演示。请用本地 HTTP 服务打开，或导入 CSV / JSON 文件。',
    start: '从写下第一个名字开始', startHint: '可以从自己或长辈写起，也可以先填好表格一次导入，把家人的名字与故事留在本地。',
    resume: '继续完善自己的家谱', resumeHint: '点人物节点旁的「±」，可管理该节点和亲属。下载 JSON 保存修改。',
    build: '＋ 新建我的家谱', continue: '继续编辑我的家谱', flower: '花型', download: '下载 JSON',
    rapeseed: '油菜花（默认）', plum: '梅花', lotus: '莲花', viewTree: '查看家谱', cancel: '取消',
    editorTitle: '新建我的家谱', startChoice: '第一步：从谁开始？', fromSelf: '从自己开始', fromAncestor: '从祖辈开始',
    selfName: '你的姓名', memberTitle: '添加或修改人物', familyTitle: '家谱名称（选填）', member: '新增或修改人物', parent: '谱中的上一级',
    earliest: '已知最早的祖辈姓名', personName: '姓名', extra: '选填：别名和备注', aliases: '别名（用逗号分隔）', note: '备注',
    selfHint: '建好自己的节点后，点「±」添加一位同姓的父亲或母亲，再从该节点往上补祖辈。',
    rootHint: '先填你知道的最早一位祖辈，建好后接着添加后代。', memberHint: '添加人物时，先选谱中已有的上一级；也可以选择已录入的人修改资料。',
    saveNote: '草稿只留在当前页面，不上传。离开前请下载 JSON，下次可打开文件继续录入。',
    rootButton: '建立家谱', addButton: '添加人物', editButton: '保存修改', newPerson: '＋ 添加新人物',
    entered: '已录入：', edited: '已更新：', unnamed: '我的家谱', downloadStarted: '已开始下载 JSON。',
    replaceDraft: '打开新文件会替换未保存的草稿。要先下载草稿，请选择取消。',
    parentOf: '上一级：', ambiguous: '有多个匹配，请在下方选择要找的人。', noAncestor: '家谱中暂未记录这两人的共同祖先。',
    nodeAction: '增删亲属：', relationTitle: '节点管理：', parents: '上一级 · 父亲或母亲', children: '下一级 · 子女', done: '完成',
    addParent: '＋ 添加上一级', addChild: '＋ 添加下一级（子女）', addParentFor: '添加上一级：', addChildFor: '添加下一级：',
    parentRole: '与当前人物的关系', chooseParentRole: '请选择父亲或母亲', father: '父亲', mother: '母亲',
    sameSurname: '请选择与当前人物同姓的父亲或母亲。',
    parentLimit: '已录入一位上级，不可再添加。', legacyParents: '旧文件已有多位上级，不可再添加。',
    deleteNode: '删除节点', deleteSelf: '删除当前节点', deleteQuestion: name => `确定删除「${name}」？`,
    deleteWarning: '只删除此人及与其相连的关系。其他人物全部保留，不会自动改接。',
    deleteWarningLast: '这是家谱中最后一个节点。删除后将回到新建入口。',
    confirmDelete: '确认删除此人', deleted: '已删除：', nodeHint: '点该节点旁的「±」，开始添加亲属。'
  }
};
const params = new URLSearchParams(location.search);
const languageParam = params.get('lang');
let lang = languageParam === 'en' || languageParam === 'zh' ? languageParam : (navigator.language.startsWith('zh') ? 'zh' : 'en');
const t = key => copy[lang][key];

let tree, findNames, workingTree;
let workingUnsaved = false;
let relationId, deletionId, relatedEntry;
const samples = {};
let expanded = new Set(), selected = [], visible = [], routeNodes = [];
let lastSearch = null, profilePerson = null, profileWaiting = false;
let version = 0, demoDataset = null;
let demoTimer, demoStep;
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
  $('csv-template').href = `examples/family-template.${lang}.csv`;
  $('csv-template').hidden = false;
  $('language').textContent = lang === 'zh' ? 'English' : '简体中文';
  $('language').setAttribute('aria-label', lang === 'zh' ? 'Switch to English' : '切换至简体中文');
  updateStart();
  screen.attr('aria-label', t('diagram'));
  graph.selectAll('.node-action').attr('aria-label', node => t('nodeAction') + node.data.name);
  status(...message);
  if (demoStep) showDemoStep(...demoStep);
}

function showDataset(payload, example = null) {
  showTree(indexTree(payload), example);
}

function showTree(next, example = null) {
  stopDemo();
  const lookup = makeSearch(next.nodes.values(), name => pinyinPro.pinyin(name, { mode: 'surname', toneType: 'none', type: 'array' }));
  tree = next;
  findNames = lookup;
  demoDataset = example;
  if (example === null) workingTree = next;
  screen.attr('aria-hidden', example === null ? null : 'true');
  updateStart();
  $('flower').value = next.flower;
  $('flower-preview').src = flowers[next.flower];
  $('download').disabled = false;
  clearComparison();
  expanded = new Set([...tree.nodes.values()].filter(person => tree.nodes.size <= 60 || person.depth < 2).map(person => person.id));
  $('tree-title').textContent = tree.title;
  $('search').value = '';
  $('results').hidden = true;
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

function layout() {
  const pedigree = tree.kind === 'pedigree';
  const root = pedigree ? { children: [...tree.nodes.values()].filter(person => !person.parent) } : tree.root;
  const hierarchy = d3.hierarchy(root, person => pedigree
    ? person.children.filter(child => person === root || child.parent === person)
    : expanded.has(person.id) ? person.children : null);
  d3.tree().nodeSize([126, 124])(hierarchy);
  const nodes = pedigree ? hierarchy.descendants().slice(1) : hierarchy.descendants();
  const positions = new Map(nodes.map(node => [node.data, node]));
  const rows = d3.group(nodes, node => node.data.row);
  for (const [row, line] of [...rows].sort(([a], [b]) => a - b)) {
    for (const node of line) {
      node.y = -row * 124;
      if (node.data.parents.length === 2) node.x = d3.mean(node.data.parents, parent => positions.get(parent).x);
    }
    line.sort((a, b) => a.x - b.x);
    for (let i = 1; i < line.length; i++) line[i].x = Math.max(line[i].x, line[i - 1].x + 126);
  }
  return { nodes, links: nodes.flatMap(target => target.data.parents.flatMap(parent => {
    const source = positions.get(parent);
    return source ? [{ source, target }] : [];
  })) };
}

const edgeKey = (parent, child) => JSON.stringify([parent.id, child.id]);

function draw(route = null, animated = false) {
  version++;
  graph.selectAll('*').remove();
  const { nodes, links } = layout();
  visible = nodes;
  const order = new Map(route?.branches.flatMap(branch => branch.map((person, i) => [edgeKey(branch[i - 1] ?? route.ancestor, person), i])) ?? []);
  const linkStep = edge => order.get(edgeKey(edge.source.data, edge.target.data));
  const depth = route ? Math.max(...route.branches.map(branch => branch.length)) : 0;
  const pathNodes = new Set(route && [route.ancestor, ...route.branches.flat()]);
  routeNodes = route ? visible.filter(node => pathNodes.has(node.data)) : [];
  const step = depth ? Math.min(210, 1500 / depth) : 0;
  graph.append('g').selectAll('path').data(links).join('path')
    .attr('class', edge => !animated && linkStep(edge) !== undefined ? 'edge active' : 'edge').attr('d', curve);
  if (animated) {
    graph.append('g').style('--step', step + 'ms').selectAll('path')
      .data(links.filter(edge => linkStep(edge) !== undefined)).join('path')
      .attr('class', 'trace').attr('d', curve).attr('pathLength', 1)
      .style('--delay', edge => (480 + linkStep(edge) * step) + 'ms');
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
    .classed('closed', d => !tree.kind && d.data.children.length > 0 && !expanded.has(d.data.id))
    .attr('r', 6).on('click', (event, d) => inspectDot(d.data));
  points.append('text').attr('class', 'node-name').on('click', (event, d) => inspect(d.data))
    .each(function (d) {
      const letters = Array.from(d.data.name);
      const length = letters.some(x => /\p{Script=Han}/u.test(x)) ? 7 : 14;
      for (let i = 0; i < letters.length; i += length) d3.select(this).append('tspan')
        .attr('x', 0).attr('y', 24 + (i / length) * 17).text(letters.slice(i, i + length).join(''));
    });
  points.append('text').attr('class', 'node-row')
    .attr('y', d => 30 + (Math.ceil(Array.from(d.data.name).length / (/\p{Script=Han}/u.test(d.data.name) ? 7 : 14)) - 1) * 17)
    .attr('dy', '1em').text(d => d.data.row + 1);
  if (demoDataset === null) {
    const action = points.append('g').attr('class', 'node-action').attr('role', 'button').attr('tabindex', 0)
      .attr('aria-label', node => t('nodeAction') + node.data.name).attr('transform', 'translate(38,0)')
      .on('click', (event, node) => openRelations(node.data))
      .on('keydown', (event, node) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openRelations(node.data);
        }
      });
    action.append('rect').attr('x', -17).attr('y', -16).attr('width', 34).attr('height', 32).attr('rx', 8);
    action.append('text').attr('dy', '.32em').text('±');
  }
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

function hideProfile() {
  profilePerson = null;
  $('profile').hidden = true;
}

function clearComparison() {
  lastSearch = null;
  selected = [];
  profileWaiting = false;
  hideProfile();
}

function renderProfile() {
  if (!profilePerson) return;
  const person = profilePerson;
  $('person-name').textContent = person.name;
  $('person-meta').textContent = person.aliases.join(' · ') || t('generation') + (person.row + 1);
  $('person-note').textContent = person.note || t('noNote');
  $('profile').hidden = false;
}

function inspect(person) {
  stopDemo();
  profilePerson = person;
  if (!profileWaiting) renderProfile();
}

function inspectDot(person) {
  inspect(person);
  if (tree.kind || !person.children.length || profileWaiting) return;
  if (expanded.has(person.id)) {
    // Keep branches required by the current search path visible.
    for (const endpoint of selected) {
      for (let ancestor = endpoint.parent; ancestor; ancestor = ancestor.parent) if (ancestor === person) return;
    }
    expanded.delete(person.id);
  } else expanded.add(person.id);
  draw(kinship(...selected));
  fit(routeNodes.length ? routeNodes : visible, reducedMotion.matches ? 0 : 240);
}

function selectSearchResult(person) {
  stopDemo();
  const previous = lastSearch;
  lastSearch = person;
  compare(person, previous);
}

function compare(person, previous, preview = false) {
  $('results').hidden = true;
  $('profile').hidden = true;
  profilePerson = preview ? null : person;
  profileWaiting = true;
  selected = previous && previous !== person ? [previous, person] : [person];
  if (!tree.kind) for (const endpoint of selected) {
    for (let ancestor = endpoint.parent; ancestor; ancestor = ancestor.parent) expanded.add(ancestor.id);
  }
  const route = kinship(...selected);
  const animated = Boolean(route && !reducedMotion.matches);
  draw(route, animated);
  const stamp = version;
  const visiblePath = route ? routeNodes : visible.filter(node => selected.includes(node.data));
  const pending = animated ? graph.selectAll('.blossom').nodes().map(flower => new Promise(resolve => {
    flower.addEventListener('animationend', resolve, { once: true });
    flower.addEventListener('animationcancel', resolve, { once: true });
  })) : [];
  const zoom = preview ? null : fit(visiblePath, reducedMotion.matches ? 0 : 480);
  if (zoom) pending.push(zoom.end());
  status(route ? 'tracing' : selected.length === 2 ? 'noAncestor' : 'next');
  const reveal = () => {
    if (stamp !== version) return;
    profileWaiting = false;
    renderProfile();
    if (route) status('connected', route.ancestor.name);
    if (!preview && matchMedia('(max-width: 650px)').matches) fit(visiblePath, 0);
  };
  if (pending.length) Promise.allSettled(pending).then(reveal);
  else reveal();
}

function showResults(demoPerson = null) {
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
    if (person === demoPerson) button.classList.add('demo-target');
    const alt = document.createElement('small');
    alt.textContent = [person.aliases[0], t('generation') + (person.row + 1), parentCaption(person)].filter(Boolean).join(' · ');
    button.append(alt);
    button.addEventListener('click', () => selectSearchResult(person));
    results.append(button);
  }
}

$('search').addEventListener('pointerdown', stopDemo);
$('search').addEventListener('input', event => { stopDemo(); if (!event.isComposing) showResults(); });
$('search').addEventListener('compositionend', () => showResults());
$('search-form').addEventListener('submit', event => {
  event.preventDefault();
  stopDemo();
  const matches = findNames?.($('search').value, 2);
  if (matches?.length === 1) selectSearchResult(matches[0]);
  else if (matches?.length > 1) { showResults(); status('ambiguous'); }
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || event.isComposing || $('editor').open || $('relations').open || !tree) return;
  stopDemo();
  $('results').hidden = true;
  clearComparison();
  draw();
  status('choose');
});
document.addEventListener('click', event => { if (!event.target.closest('#search-form')) $('results').hidden = true; });
$('close').onclick = hideProfile;
$('language').onclick = () => {
  lang = lang === 'en' ? 'zh' : 'en';
  translate();
  if (!$('profile').hidden) renderProfile();
};

function showDemoStep(key, detail) {
  demoStep = [key, detail];
  $('demo-step').textContent = t(key) + detail;
  $('demo-step').hidden = false;
}

function stopDemo() {
  clearTimeout(demoTimer);
  demoTimer = demoStep = undefined;
  $('demo-step').hidden = true;
  $('results').querySelector('.demo-target')?.classList.remove('demo-target');
}

function demonstrateSearch(person, step, select) {
  showDemoStep(step, person.name);
  $('search').value = person.name;
  showResults(person);
  demoTimer = setTimeout(select, 1200);
}

$('demo').onclick = () => {
  const example = $('example').value;
  if (!samples[example]) return;
  if (demoDataset !== example) showDataset(samples[example], example);
  else {
    stopDemo();
    selected = [];
    profileWaiting = false;
    hideProfile();
    draw();
    fit(visible, 0);
    status('choose');
  }
  const first = tree.nodes.get('demo-west'), second = tree.nodes.get('demo-east');
  demoTimer = setTimeout(() => {
    demonstrateSearch(first, 'demoFirst', () => {
      compare(first, null, true);
      showDemoStep('demoSelected', first.name);
      demoTimer = setTimeout(() => demonstrateSearch(second, 'demoSecond', () => {
        demoTimer = undefined;
        showDemoStep('demoLink', first.name + ' → ' + second.name);
        compare(second, first);
      }), 650);
    });
    $('search-form').scrollIntoView({ block: 'nearest' });
  }, 0);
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

function parentCaption(person) {
  return person.parents.length ? t('parentOf') + person.parents.map(parent => parent.name).join(' / ') : '';
}

function updateStartChoice() {
  const self = $('start-self').checked;
  $('editor-hint').textContent = t(self ? 'selfHint' : 'rootHint');
  $('name-label').textContent = t(self ? 'selfName' : 'earliest');
}
$('start-choice').onchange = updateStartChoice;

function editorFields(id = '', parentId = null) {
  const draft = workingTree;
  const relative = relatedEntry && draft.nodes.get(relatedEntry.anchorId);
  $('start-choice').hidden = Boolean(draft);
  $('title-row').hidden = Boolean(draft);
  $('member-row').hidden = !draft || Boolean(relative);
  $('parent-row').hidden = !draft || Boolean(relative) || Boolean(id);
  const addingParent = relative && relatedEntry.direction === 'parent';
  $('parent-role-row').hidden = !addingParent;
  $('parent-role').disabled = !addingParent;
  $('parent-role').value = '';
  $('view-tree').hidden = !draft || Boolean(relative);
  $('cancel-editor').hidden = Boolean(draft) && !relative;
  $('download-draft').hidden = !draft || Boolean(relative);
  $('editor-title').textContent = relative ? t(relatedEntry.direction === 'parent' ? 'addParentFor' : 'addChildFor') + relative.name : t(draft ? 'memberTitle' : 'editorTitle');
  $('editor-hint').textContent = relative ? '' : t('memberHint');
  $('name-label').textContent = t('personName');
  if (!draft) updateStartChoice();
  $('save-person').textContent = t(draft ? (id ? 'editButton' : 'addButton') : 'rootButton');
  const options = [...(draft?.nodes.values() ?? [])].map(person =>
    [person.id, [person.name, t('generation') + (person.row + 1), parentCaption(person)].filter(Boolean).join(' · ')]);
  $('member').replaceChildren(new Option(t('newPerson'), ''), ...options.map(([value, label]) => new Option(label, value)));
  $('member').value = id;
  $('parent').replaceChildren(...options.map(([value, label]) => new Option(label, value)));
  $('parent').value = parentId ?? draft?.root.id ?? '';
  const person = id ? draft.nodes.get(id) : null;
  $('member-name').value = person?.name ?? '';
  $('aliases').value = person?.aliases.join(', ') ?? '';
  $('note').value = person?.note ?? '';
}

function openEditor(entry = null) {
  stopDemo();
  relatedEntry = entry;
  $('editor-status').textContent = '';
  $('extra').open = false;
  editorFields();
  $('editor').showModal();
  (entry ? $('member-name') : workingTree ? $('parent') : $('start-choice').querySelector(':checked')).focus();
}
$('build').onclick = () => openEditor();
$('member').onchange = () => editorFields($('member').value);
$('cancel-editor').onclick = () => {
  $('editor').close();
  if (relatedEntry) openRelations(workingTree.nodes.get(relatedEntry.anchorId));
};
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
  workingUnsaved = true;
  if (relatedEntry) {
    const { anchorId, direction } = relatedEntry;
    showTree(addRelatedPerson(workingTree, anchorId, direction, { name, aliases, note, parentRole: $('parent-role').value }).tree);
    status('entered', name);
    $('editor').close();
    openRelations(workingTree.nodes.get(anchorId));
    return;
  }
  if (!workingTree) {
    showDataset({ title: $('family-title').value.trim() || t('unnamed'), focusId: 'root', people: [{ id: 'root', name, aliases, note }] });
    if ($('start-self').checked) {
      $('editor').close();
      status('nodeHint');
      focusNodeAction('root');
      return;
    }
  } else {
    showTree(savePerson(workingTree, { id, parentId, name, aliases, note }).tree);
  }
  $('editor-status').textContent = t(id ? 'edited' : 'entered') + name;
  editorFields('', parentId || null);
  $('member-name').focus();
};

function focusNodeAction(id) {
  graph.selectAll('.node-action').filter(node => node.data.id === id).node()?.focus();
}

function populateRelations() {
  const person = workingTree.nodes.get(relationId);
  $('relations-title').textContent = t('relationTitle') + person.name;
  const count = person.parents.length;
  $('add-parent').disabled = count > 0;
  $('add-parent').textContent = t(count > 1 ? 'legacyParents' : count ? 'parentLimit' : 'addParent');
  $('relationships').hidden = false;
  $('delete-confirmation').hidden = true;
  for (const group of ['parents', 'children']) {
    const list = $(group + '-list');
    list.replaceChildren();
    for (const relative of person[group]) {
      const row = document.createElement('li');
      const name = document.createElement('span');
      name.textContent = relative.name + (group === 'parents' && person.parentRole ? ' · ' + t(person.parentRole) : '');
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = t('deleteNode');
      remove.setAttribute('aria-label', t('deleteNode') + ': ' + relative.name);
      remove.onclick = () => askDelete(relative.id);
      row.append(name, remove);
      list.append(row);
    }
  }
}

function askDelete(id) {
  deletionId = id;
  $('delete-question').textContent = t('deleteQuestion')(workingTree.nodes.get(id).name);
  $('delete-warning').textContent = t(workingTree.nodes.size === 1 ? 'deleteWarningLast' : 'deleteWarning');
  $('relationships').hidden = true;
  $('delete-confirmation').hidden = false;
  $('cancel-delete').focus();
}

function openRelations(person) {
  stopDemo();
  relationId = person.id;
  populateRelations();
  $('relations').showModal();
}
for (const direction of ['parent', 'child']) {
  $('add-' + direction).onclick = () => {
    $('relations').close();
    openEditor({ anchorId: relationId, direction });
  };
}
$('close-relations').onclick = () => { $('relations').close(); focusNodeAction(relationId); };
$('delete-self').onclick = () => askDelete(relationId);
$('cancel-delete').onclick = () => { populateRelations(); $('close-relations').focus(); };
$('confirm-delete').onclick = () => {
  const name = workingTree.nodes.get(deletionId).name;
  const next = removePerson(workingTree, deletionId);
  if (!next) {
    $('relations').close();
    workingTree = undefined;
    workingUnsaved = false;
    const example = $('example').value;
    if (samples[example]) showDataset(samples[example], example);
    else {
      tree = findNames = undefined;
      version++;
      clearComparison();
      graph.selectAll('*').remove();
      $('tree-title').textContent = '';
      $('results').hidden = true;
      $('download').disabled = true;
      updateStart();
    }
    $('build').focus();
  } else {
    showTree(next);
    workingUnsaved = true;
    if (deletionId === relationId) {
      $('relations').close();
      focusNodeAction(next.root.id);
    } else {
      populateRelations();
      $('close-relations').focus();
    }
  }
  status('deleted', name);
};

$('open').onclick = () => $('json').click();
$('json').onchange = async () => {
  const file = $('json').files[0];
  if (!file) return;
  const isCsv = /\.csv$/i.test(file.name);
  try {
    if (/\.xlsx?$/i.test(file.name)) { status('needCsv'); return; }
    const payload = isCsv
      ? importCsv(new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer()), file.name.replace(/\.csv$/i, ''))
      : JSON.parse(await file.text());
    const incoming = indexTree(payload);
    if (workingUnsaved && !window.confirm(t('replaceDraft'))) return;
    showTree(incoming);
    workingUnsaved = false;
    if (isCsv) status('csvLoaded', String(incoming.nodes.size));
  }
  catch (error) {
    if (isCsv) status('badCsv', ' ' + describeCsvError(error, lang));
    else status('badFile', ' ' + error.message);
  }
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
