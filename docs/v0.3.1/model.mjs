export const flowers = Object.freeze({ rapeseed: 'flower.svg', plum: 'plum.svg', lotus: 'lotus.svg' });
const parentRoles = ['father', 'mother', 'parent', 'adoptive', 'step'];

function readPerson(raw, nodes) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw Error('Expected a person object');
  if (typeof raw.id !== 'string' || !raw.id.trim() || nodes.has(raw.id)) throw Error('Every person needs a unique string id');
  if (typeof raw.name !== 'string' || !raw.name.trim()) throw Error('Every person needs a name');
  const aliases = raw.aliases ?? [];
  if (!Array.isArray(aliases) || aliases.some(a => typeof a !== 'string')) throw Error('Aliases must be an array of strings');
  const generation = raw.generation ?? null;
  if (generation !== null && (!Number.isSafeInteger(generation) || generation < 0)) throw Error('Generation must be a non-negative integer');
  const person = { id: raw.id, name: raw.name.trim(), aliases, note: typeof raw.note === 'string' ? raw.note : '', generation };
  for (const field of ['story', 'source', 'question']) {
    if (typeof raw[field] === 'string' && raw[field].trim()) person[field] = raw[field].trim();
  }
  if (raw.provisional === true) person.provisional = true;
  nodes.set(person.id, person);
  return person;
}

// Accepts nested JSON and flat records, including older files with two parents.
export function indexTree(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw Error('Expected a tree object');
  const nodes = new Map();
  const meta = {
    nodes, title: typeof payload.title === 'string' ? payload.title : '',
    flower: typeof payload.flower === 'string' && Object.hasOwn(flowers, payload.flower) ? payload.flower : 'rapeseed'
  };
  const tree = Object.hasOwn(payload, 'people') ? indexPedigree(payload, meta) : { ...meta, root: visit(payload.root ?? payload, null) };
  tree.terms = payload.terms ?? [];
  if (!Array.isArray(tree.terms) || !tree.terms.every(term => term && nodes.has(term.from) &&
    nodes.has(term.to) && term.from !== term.to && typeof term.label === 'string')) throw Error('Invalid family term');
  return tree;

  function visit(raw, parent) {
    const node = readPerson(raw, nodes);
    const depth = parent ? parent.depth + 1 : 0;
    const row = node.generation ?? (parent ? parent.row + 1 : 0);
    if (row < (parent?.row ?? 0)) throw Error('Generation must be at least the parent’s');
    const children = raw.children ?? [];
    if (!Array.isArray(children)) throw Error('Children must be an array');
    Object.assign(node, { parent, parents: parent ? [parent] : [], depth, row });
    node.children = children.map(child => visit(child, node));
    return node;
  }
}

function indexPedigree(payload, meta) {
  const { nodes } = meta;
  if (!Array.isArray(payload.people) || !payload.people.length) throw Error('Expected a non-empty people array');
  for (const raw of payload.people) readPerson(raw, nodes).children = [];
  const pending = new Map(), ordered = [];
  for (const raw of payload.people) {
    const node = nodes.get(raw.id), ids = raw.parents ?? [];
    if (!Array.isArray(ids) || ids.length > 2 || new Set(ids).size !== ids.length || ids.some(id => id === node.id || !nodes.has(id))) {
      throw Error('Each parent must be a distinct person in the tree (up to two)');
    }
    node.parents = ids.map(id => nodes.get(id));
    node.parent = node.parents[0] ?? null;
    node.parentRoles = ids.map((id, i) => {
      const role = raw.parentRoles?.[i] ?? (ids.length === 1 ? raw.parentRole : null);
      return parentRoles.includes(role) ? role : 'parent';
    });
    node.parentRole = ids.length === 1 ? node.parentRoles[0] : null;
    node.parents.forEach(parent => parent.children.push(node));
    pending.set(node, ids.length);
    if (!ids.length) ordered.push(node);
  }
  for (const node of ordered) {
    node.row = node.parents.reduce((row, parent) => Math.max(row, parent.row + 1), node.generation ?? 0);
    for (const child of node.children) {
      const count = pending.get(child) - 1;
      pending.set(child, count);
      if (!count) ordered.push(child);
    }
  }
  if (ordered.length !== nodes.size) throw Error('Parent relationships cannot form a cycle');
  alignGenerations(ordered);
  return { ...meta, kind: 'pedigree', root: nodes.get(payload.focusId) ?? nodes.values().next().value };
}

// Use one row per generation where compatible with the ancestry and any legacy offsets.
function alignGenerations(ordered) {
  const relative = new Map();
  for (const start of ordered) {
    if (relative.has(start)) continue;
    const component = [start];
    let shift = 0, consistent = true, explicitShift;
    relative.set(start, 0);
    for (const node of component) {
      const row = relative.get(node);
      shift = Math.max(shift, -row);
      if (node.generation !== null) {
        const needed = node.generation - row;
        if (explicitShift !== undefined && needed !== explicitShift) consistent = false;
        explicitShift = needed;
      }
      for (const [neighbors, step] of [[node.parents, -1], [node.children, 1]]) {
        for (const neighbor of neighbors) {
          if (relative.has(neighbor)) {
            if (relative.get(neighbor) !== row + step) consistent = false;
          } else {
            relative.set(neighbor, row + step);
            component.push(neighbor);
          }
        }
      }
    }
    if (consistent) for (const node of component) node.row = relative.get(node) + Math.max(shift, explicitShift ?? 0);
  }
}

function personRecord(person) {
  return { id: person.id, name: person.name, ...(person.aliases.length && { aliases: [...person.aliases] }), ...(person.note && { note: person.note }),
    ...(person.provisional && { provisional: true }),
    ...(person.story && { story: person.story }), ...(person.source && { source: person.source }),
    ...(person.question && { question: person.question }) };
}

function pedigreeRecord(tree) {
  return {
    title: tree.title, flower: tree.flower, ...(tree.terms.length && { terms: tree.terms.map(term => ({ ...term })) }), focusId: tree.root.id,
    people: [...tree.nodes.values()].map(person => ({
      ...personRecord(person), ...(person.parents.length && { parents: person.parents.map(parent => parent.id) }),
      ...(person.parentRole && { parentRole: person.parentRole }),
      ...(person.parentRoles?.length === 2 && { parentRoles: [...person.parentRoles] }),
      ...(person.generation !== null && { generation: person.generation })
    }))
  };
}

export function exportTree(tree) {
  if (tree.kind === 'pedigree') return pedigreeRecord(tree);
  function record(person) {
    return {
      ...personRecord(person),
      ...(person.row !== (person.parent ? person.parent.row + 1 : 0) && { generation: person.row }),
      ...(person.children.length && { children: person.children.map(record) })
    };
  }
  return { title: tree.title, flower: tree.flower, ...(tree.terms.length && { terms: tree.terms.map(term => ({ ...term })) }), root: record(tree.root) };
}

export function savePerson(tree, { id, parentId, name, aliases = [], note = '', story, source, question, provisional }) {
  const info = { name, aliases, note, story, source, question, provisional };
  if (!id) return addRelatedPerson(tree, parentId, 'child', info);
  const payload = pedigreeRecord(tree);
  const person = payload.people.find(person => person.id === id);
  if (!person) throw Error('Unknown person');
  Object.assign(person, info);
  const next = indexTree(payload);
  return { tree: next, person: next.nodes.get(id) };
}

function addParent(record, parentId, role) {
  if (!parentRoles.includes(role)) throw Error('Choose a parent role');
  const ids = record.parents ??= [];
  if (ids.length >= 2) throw Error('Up to two parents');
  if (ids.length) {
    record.parentRoles = [record.parentRole ?? 'parent', role];
    delete record.parentRole;
  } else record.parentRole = role;
  ids.push(parentId);
}

export function linkParent(tree, childId, parentId, role) {
  const payload = pedigreeRecord(tree);
  addParent(payload.people.find(p => p.id === childId), parentId, role);
  return indexTree(payload);
}

function detach(record, parentId) {
  const i = record.parents?.indexOf(parentId) ?? -1;
  if (i === -1) return;
  record.parents.splice(i, 1);
  record.parentRole = record.parentRoles?.[1 - i];
  delete record.parentRoles;
}

export function unlinkParent(tree, childId, parentId) {
  const payload = pedigreeRecord(tree);
  detach(payload.people.find(p => p.id === childId), parentId);
  return indexTree(payload);
}

export function addRelatedPerson(tree, anchorId, direction, { name, aliases = [], note = '', parentRole, story, source, question, provisional }) {
  const payload = pedigreeRecord(tree);
  const anchor = payload.people.find(person => person.id === anchorId);
  if (!anchor) throw Error('Choose a parent or child already in the tree');
  let i = tree.nodes.size + 1;
  while (tree.nodes.has('person-' + i)) i++;
  const id = 'person-' + i;
  const person = { id, name, aliases, note, story, source, question, provisional };
  if (direction === 'parent') addParent(anchor, id, parentRole);
  else if (direction === 'child') addParent(person, anchorId, parentRole || 'parent');
  else throw Error('Choose parent or child');
  payload.people.push(person);
  const next = indexTree(payload);
  return { tree: next, person: next.nodes.get(id) };
}

export function removePerson(tree, id) {
  if (!tree.nodes.has(id)) throw Error('Unknown person');
  if (tree.nodes.size === 1) return null;
  const payload = pedigreeRecord(tree);
  payload.people = payload.people.filter(person => person.id !== id);
  payload.terms = payload.terms?.filter(term => term.from !== id && term.to !== id);
  for (const person of payload.people) detach(person, id);
  return indexTree(payload);
}

function ancestry(node) {
  const routes = new Map([[node, { next: null, length: 0 }]]);
  for (const [person, { length }] of routes) {
    for (const parent of person.parents) if (!routes.has(parent)) routes.set(parent, { next: person, length: length + 1 });
  }
  return routes;
}

export function kinship(first, second, via) {
  if (!first || !second || first === second) return null;
  const left = ancestry(first), right = ancestry(second);
  let distance = Infinity;
  const choices = [];
  for (const [person, a] of left) {
    const b = right.get(person);
    if (!b || a.length + b.length > distance) continue;
    if (a.length + b.length < distance) choices.length = 0;
    distance = a.length + b.length;
    choices.push(person);
  }
  if (!choices.length) return null;
  choices.sort((a, b) => b.row - a.row);
  const ancestor = choices.includes(via) ? via : choices[0];
  const branches = [left, right].map(routes => {
    const branch = [];
    for (let node = routes.get(ancestor).next; node; node = routes.get(node).next) branch.push(node);
    return branch;
  });
  return { ancestor, branches, choices };
}

function fold(text) {
  return text.normalize('NFKC').trim().toLowerCase();
}

function latinKey(text) {
  return text.normalize('NFD').replace(/(\p{Script=Latin})\p{M}+/gu, '$1').replace(/[’‘]/g, "'");
}

function pinyinKey(text) {
  return fold(text).normalize('NFKD')
    .replace(/u\u0308|u:/g, 'v')
    .replace(/\p{M}|[\s._'’\-1-5]/gu, '');
}

export function makeSearch(nodes, romanize = () => []) {
  const entries = Array.from(nodes, person => {
    const names = [person.name, ...person.aliases].map(fold);
    const phonetics = names.filter(name => /\p{Script=Han}/u.test(name)).map(name => {
      const syllables = romanize(name).map(pinyinKey);
      return [syllables.join(''), syllables.map(s => s[0]).join('')];
    });
    return { person, names, phonetics, variants: names.map(latinKey) };
  });
  return (value, limit = 12) => {
    const query = fold(value);
    if (!query) return [];
    const pinyin = pinyinKey(query);
    const variant = latinKey(query);
    const isLatin = /^[a-z]+$/.test(pinyin);
    return entries.flatMap(({ person, names, phonetics, variants }) => {
      if (names.includes(query) || (isLatin && phonetics.some(([full]) => full === pinyin))) return [{ person, rank: 0 }];
      if (variants.includes(variant) || isLatin && phonetics.some(([, initials]) => initials === pinyin)) return [{ person, rank: 1 }];
      if (variants.some(n => n.includes(variant)) || (isLatin && pinyin.length > 1 && phonetics.some(([full]) => full.startsWith(pinyin)))) return [{ person, rank: 2 }];
      return [];
    }).sort((a, b) => a.rank - b.rank).slice(0, limit).map(hit => hit.person);
  };
}

export function relationship(route, lang) {
  const [a,b] = route.branches.map(side => side.length);
  const near = Math.min(a,b), far = Math.max(a,b), gap = far - near;
  const zh = lang === 'zh';
  const roles = route.branches.flatMap(side => side.map((child, i) =>
    child.parentRoles?.[child.parents.indexOf(side[i - 1] ?? route.ancestor)]));
  if (roles.includes('step') || roles.includes('adoptive')) {
    return zh ? '家庭关系' : 'Family connection';
  }
  if (!near) {
    return (zh ? ['', '亲子', '祖孙', '曾祖孙'] : ['', 'Parent and child', 'Grandparent and grandchild', 'Great-grandparent and great-grandchild'])[far]
      ?? (zh ? '直系亲属' : 'Direct line');
  }
  if (near === 1) {
    if (far === 1) return zh ? '兄弟姐妹' : 'Siblings';
    if (far === 2) return zh ? '叔伯姑舅姨与侄甥辈' : 'Aunt or uncle and niece or nephew';
    return zh ? '旁系亲属' : 'Extended family';
  }
  if (zh) {
    if (gap) return '旁系亲属 · 相差 ' + gap + ' 辈';
    if (near === 2) return '同辈堂表亲';
    if (near === 3) return '同辈旁亲 · 共同曾祖辈';
    return '同辈旁亲';
  }
  const degree = near - 1;
  const suffix = [11,12,13].includes(degree % 100) ? 'th' : ({1:'st', 2:'nd', 3:'rd'}[degree % 10] ?? 'th');
  return (['', 'First', 'Second', 'Third'][degree] ?? degree + suffix) + ' cousins' +
    (gap === 0 ? '' : gap === 1 ? ' once removed' : gap === 2 ? ' twice removed' : ' ' + gap + ' times removed');
}
