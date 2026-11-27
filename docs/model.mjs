export const flowers = Object.freeze({ rapeseed: 'flower.svg', plum: 'plum.svg', lotus: 'lotus.svg' });

// Sanitizes a nested, single-parent family tree. No DOM or network dependencies.
export function indexTree(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw Error('Expected a tree object');
  const nodes = new Map();
  function visit(raw, parent) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw Error('Expected a person object');
    if (typeof raw.id !== 'string' || !raw.id.trim() || nodes.has(raw.id)) throw Error('Every person needs a unique string id');
    if (typeof raw.name !== 'string' || !raw.name.trim()) throw Error('Every person needs a name');
    const depth = parent ? parent.depth + 1 : 0;
    const row = raw.generation ?? (parent ? parent.row + 1 : 0);
    if (!Number.isSafeInteger(row) || row < (parent?.row ?? 0)) throw Error('Generation must be a non-negative integer, at least the parent’s');
    const aliases = raw.aliases ?? [];
    if (!Array.isArray(aliases) || aliases.some(a => typeof a !== 'string')) throw Error('Aliases must be an array of strings');
    const children = raw.children ?? [];
    if (!Array.isArray(children)) throw Error('Children must be an array');
    const node = {
      id: raw.id, name: raw.name.trim(), aliases, parent, depth, row,
      note: typeof raw.note === 'string' ? raw.note : ''
    };
    nodes.set(node.id, node);
    node.children = children.map(child => visit(child, node));
    return node;
  }
  const root = visit(payload.root ?? payload, null);
  return {
    root, nodes, title: typeof payload.title === 'string' ? payload.title : '',
    flower: typeof payload.flower === 'string' && Object.hasOwn(flowers, payload.flower) ? payload.flower : 'rapeseed'
  };
}

export function exportTree(tree) {
  function record(person) {
    return {
      id: person.id, name: person.name,
      ...(person.row !== (person.parent ? person.parent.row + 1 : 0) && { generation: person.row }),
      ...(person.aliases.length && { aliases: [...person.aliases] }),
      ...(person.note && { note: person.note }),
      ...(person.children.length && { children: person.children.map(record) })
    };
  }
  return { title: tree.title, flower: tree.flower, root: record(tree.root) };
}

export function savePerson(tree, { id, parentId, name, aliases = [], note = '' }) {
  const payload = exportTree(tree);
  const records = new Map();
  function collect(person) {
    records.set(person.id, person);
    person.children?.forEach(collect);
  }
  collect(payload.root);
  if (id) {
    const person = records.get(id);
    if (!person) throw Error('Unknown person');
    Object.assign(person, { name, aliases, note });
  } else {
    const parent = records.get(parentId);
    if (!parent) throw Error('Choose a parent already in the tree');
    let i = records.size + 1;
    while (records.has('person-' + i)) i++;
    id = 'person-' + i;
    (parent.children ??= []).push({ id, name, aliases, note });
  }
  const next = indexTree(payload);
  return { tree: next, person: next.nodes.get(id) };
}

export function pathTo(node) {
  const path = [];
  for (let current = node; current; current = current.parent) path.push(current);
  return path.reverse();
}

export function kinship(first, second) {
  if (!first || !second || first === second) return null;
  const left = pathTo(first);
  const right = pathTo(second);
  let split = 0;
  while (split < left.length && left[split] === right[split]) split++;
  if (!split) return null;
  return { ancestor: left[split - 1], branches: [left.slice(split), right.slice(split)] };
}

function fold(text) {
  return text.normalize('NFKC').trim().toLowerCase();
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
    return { person, names, phonetics };
  });
  return (value, limit = 12) => {
    const query = fold(value);
    if (!query) return [];
    const pinyin = pinyinKey(query);
    const isLatin = /^[a-z]+$/.test(pinyin);
    return entries.flatMap(({ person, names, phonetics }) => {
      if (names.includes(query) || (isLatin && phonetics.some(([full]) => full === pinyin))) return [{ person, rank: 0 }];
      if (isLatin && phonetics.some(([, initials]) => initials === pinyin)) return [{ person, rank: 1 }];
      if (names.some(n => n.includes(query)) || (isLatin && pinyin.length > 1 && phonetics.some(([full]) => full.startsWith(pinyin)))) return [{ person, rank: 2 }];
      return [];
    }).sort((a, b) => a.rank - b.rank).slice(0, limit).map(hit => hit.person);
  };
}
