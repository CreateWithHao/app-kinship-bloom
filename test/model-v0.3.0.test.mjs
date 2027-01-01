import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { indexTree, kinship, relationship, makeSearch, exportTree, savePerson, addRelatedPerson, removePerson, linkParent, unlinkParent } from '../docs/v0.3.0/model.mjs';

const sample = JSON.parse(readFileSync(new URL('../docs/v0.3.0/examples/family.json', import.meta.url), 'utf8'));
const english = JSON.parse(readFileSync(new URL('../docs/v0.3.0/examples/family.en.json', import.meta.url), 'utf8'));
const tree = indexTree(sample);
const ids = route => route.branches.map(branch => branch.map(person => person.id));

test('both branches start below the nearest shared ancestor', () => {
  const route = kinship(tree.nodes.get('demo-west'), tree.nodes.get('demo-east'));
  assert.equal(route.ancestor.id, 'founder');
  assert.deepEqual(ids(route), [['west', 'river', 'demo-west'], ['east', 'light', 'demo-east']]);
  const closer = kinship(tree.nodes.get('demo-west'), tree.nodes.get('camellia'));
  assert.equal(closer.ancestor.id, 'river');
  assert.deepEqual(ids(closer), [['demo-west'], ['camellia']]);
});

test('ancestor–descendant paths have an empty branch; a repeated name is not a pair', () => {
  const ancestor = tree.nodes.get('east');
  const child = tree.nodes.get('demo-east');
  assert.deepEqual(ids(kinship(ancestor, child)), [[], ['light', 'demo-east']]);
  assert.equal(kinship(child, child), null);
});

test('supports explicit generations and inherited rows', () => {
  const { nodes } = indexTree({ id: 'r', name: 'R', generation: 5, children: [
    { id: 'a', name: 'A', children: [{ id: 'c', name: 'C', generation: 8 }] }, { id: 'b', name: 'B', generation: 6 }
  ] });
  assert.equal(nodes.get('a').row, nodes.get('b').row);
  assert.equal(nodes.get('c').row, 8);
});

test('matches Chinese, aliases, spaced pinyin, initials and tone marks', () => {
  const search = makeSearch(tree.nodes.values(), text => ({
    吴悦棠: ['wu', 'yue', 'tang'], 吴嘉穗: ['wu', 'jia', 'sui']
  }[text] ?? []));
  for (const query of ['吴悦棠', 'Wu Yuetang', 'wu yue tang', 'Wú Yuètáng', 'wu2 yue4 tang2', 'wyt']) {
    assert.equal(search(query)[0]?.id, 'demo-east', query);
  }
  assert.deepEqual(search('not found'), []);
});

test('both fictional samples have name notes and the same six-edge demo', () => {
  for (const [payload, surname] of [[sample, /^吴/], [english, / Wells$/]]) {
    const data = indexTree(payload);
    assert.equal(data.nodes.size, 11);
    assert.ok([...data.nodes.values()].every(node => surname.test(node.name) && node.note.length > 0));
    const route = kinship(data.nodes.get('demo-west'), data.nodes.get('demo-east'));
    assert.equal(route.ancestor.id, 'founder');
    assert.deepEqual(route.branches.map(list => list.length), [3, 3]);
  }
  const search = makeSearch(indexTree(english).nodes.values());
  assert.equal(search('iris wells')[0]?.id, 'demo-east');
});

test('rejects duplicate IDs and invalid shape', () => {
  const r = { id: 'x', name: 'X' };
  assert.throws(() => indexTree({ ...r, children: [r] }), /unique/);
  assert.throws(() => indexTree({ ...r, generation: '2世' }), /Generation/);
  assert.throws(() => indexTree({ ...r, children: {} }), /Children/);
  assert.throws(() => indexTree({ ...r, aliases: [123] }), /Aliases/);
});

test('legacy and unknown flowers default to rapeseed; known choices round trip', () => {
  assert.equal(indexTree(sample).flower, 'rapeseed');
  assert.equal(indexTree({ ...sample, flower: 'something-else' }).flower, 'rapeseed');
  for (const flower of ['rapeseed', 'plum', 'lotus']) {
    const loaded = indexTree(exportTree(indexTree({ ...sample, flower })));
    assert.equal(loaded.flower, flower);
    assert.equal(loaded.nodes.size, tree.nodes.size);
  }
});

test('entry adds a person under the chosen parent and corrects a name without changing the ID', () => {
  const original = indexTree({ title: 'Example', flower: 'lotus', root: { id: 'root', name: 'Ancestor', children: [
    { id: 'person-3', name: 'Branch', generation: 4 }
  ] } });
  const { tree: added, person } = savePerson(original, { parentId: 'person-3', name: 'New child', aliases: ['Child'], note: 'Note' });
  assert.equal(added.nodes.size, 3);
  assert.equal(original.nodes.size, 2);
  assert.equal(person.parent.id, 'person-3');
  assert.equal(person.row, 5);
  const corrected = savePerson(added, { id: person.id, name: 'Corrected', aliases: ['Child'], note: 'Note' }).tree;
  const loaded = indexTree(exportTree(corrected));
  assert.equal(loaded.nodes.get(person.id).name, 'Corrected');
  assert.equal(loaded.nodes.get('person-3').row, 4);
  assert.equal(loaded.flower, 'lotus');
  assert.throws(() => savePerson(loaded, { parentId: 'missing', name: 'Nobody' }), /parent/i);
});

test('a self-first tree accepts two parents and multiple children, then round trips', () => {
  let data = indexTree({ flower: 'lotus', focusId: 'me', people: [{ id: 'me', name: 'Me' }] });
  const add = (anchor, direction, name, parentRole) => {
    const added = addRelatedPerson(data, anchor, direction, { name, parentRole });
    data = added.tree;
    return added.person.id;
  };
  assert.throws(() => add('me', 'parent', 'Unknown relation'), /parent role/);
  const parent = add('me', 'parent', 'Mother', 'mother');
  const other = add('me', 'parent', 'Father', 'father');
  const grand = add(parent, 'parent', 'Grandparent', 'father');
  const child = add('me', 'child', 'Child');
  const sibling = add('me', 'child', 'Sibling');
  const loaded = indexTree(exportTree(data));
  const at = id => loaded.nodes.get(id);
  assert.equal(loaded.root.id, 'me');
  assert.deepEqual(at('me').parents.map(person => person.id), [parent, other]);
  assert.deepEqual(at('me').parentRoles, ['mother', 'father']);
  assert.equal(at(parent).parentRole, 'father');
  assert.deepEqual(at('me').children.map(person => person.id), [child, sibling]);
  assert.equal(at(child).row, at(sibling).row);
  assert.deepEqual(ids(kinship(at(grand), at(child))), [[], [parent, 'me', child]]);
  assert.equal(loaded.flower, 'lotus');
});

test('deleting a parent or child removes only that person and their links', () => {
  const data = indexTree({ focusId: 'me', people: [
    { id: 'grand', name: 'Grandparent' }, { id: 'father', name: 'Father', parents: ['grand'] },
    { id: 'mother', name: 'Mother' }, { id: 'me', name: 'Me', parents: ['father', 'mother'] },
    { id: 'child', name: 'Child', parents: ['me'] }, { id: 'grandchild', name: 'Grandchild', parents: ['child'] }
  ] });
  const next = indexTree(exportTree(removePerson(removePerson(data, 'father'), 'child')));
  assert.deepEqual([...next.nodes.keys()], ['grand', 'mother', 'me', 'grandchild']);
  assert.equal(next.nodes.get('me').parents[0].id, 'mother');
  assert.equal(next.nodes.get('grandchild').parents.length, 0);
  assert.equal(next.nodes.get('grand').children.length, 0);
  assert.equal(data.nodes.size, 6);
});

test('direct node editing converts legacy data without losing people or their notes', () => {
  const result = addRelatedPerson(tree, 'founder', 'parent', { name: 'Older ancestor', parentRole: 'father' });
  const loaded = indexTree(exportTree(result.tree));
  assert.equal(loaded.nodes.size, tree.nodes.size + 1);
  assert.equal(loaded.nodes.get('founder').parents[0].id, result.person.id);
  assert.equal(loaded.nodes.get('demo-west').note, tree.nodes.get('demo-west').note);
  assert.equal(kinship(loaded.nodes.get('demo-west'), loaded.nodes.get('demo-east')).ancestor.id, 'founder');
});

test('older files preserve their recorded parents, but cannot add another', () => {
  const old = indexTree({ people: [
    { id: 'me', name: 'Me', parents: ['a', 'b'] }, { id: 'a', name: 'A' }, { id: 'b', name: 'B' }
  ] });
  const next = addRelatedPerson(old, 'me', 'child', { name: 'Child' }).tree;
  assert.deepEqual(indexTree(exportTree(next)).root.parents.map(person => person.id), ['a', 'b']);
  assert.throws(() => addRelatedPerson(next, 'me', 'parent', { name: 'C', parentRole: 'father' }), /two parents/);
  const revised = addRelatedPerson(tree, 'demo-west', 'parent', { name: 'C', parentRole: 'mother' });
  assert.deepEqual(revised.tree.nodes.get('demo-west').parentRoles, ['parent', 'mother']);
});

test('deleting the starting node preserves the other people, and deleting the last node clears the tree', () => {
  const start = indexTree({ people: [{ id: 'a', name: 'A' }] });
  const { tree: expanded, person: child } = addRelatedPerson(start, 'a', 'child', { name: 'Child' });
  const next = removePerson(expanded, 'a');
  assert.equal(next.root.id, child.id);
  assert.equal(next.root.parents.length, 0);
  assert.equal(removePerson(next, child.id), null);
  assert.equal(start.nodes.size, 1);
});

test('two-parent JSON rejects unknown parents and cycles', () => {
  assert.throws(() => indexTree({ people: [{ id: 'a', name: 'A', parents: ['missing'] }] }), /distinct person/);
  assert.throws(() => indexTree({ people: [
    { id: 'a', name: 'A', parents: ['b'] }, { id: 'b', name: 'B', parents: ['a'] }
  ] }), /cycle/);
});

test('link an existing parent, select both nearest routes, correct a link without deleting a person', () => {
  const people = [{ id: '1', name: 'A' }, { id: '2', name: 'B' },
    { id: '3', name: 'C', parents: ['1'], parentRole: 'mother' }, { id: '4', name: 'D', parents: ['2','1'] }];
  const draft = indexTree({ people });
  const data = indexTree(exportTree(linkParent(draft, '3', '2', 'adoptive')));
  const [a,b,c,d] = data.nodes.values();
  assert.deepEqual(kinship(c,d).choices, [a,b]);
  assert.equal(kinship(c,d,b).ancestor, b);
  assert.deepEqual(c.parentRoles, ['mother', 'adoptive']);
  assert.equal(removePerson(data, '2').nodes.get('3').parentRole, 'mother');
  const edited = unlinkParent(data, '3', '1');
  assert.equal(edited.nodes.get('3').parentRole, 'adoptive');
  assert.equal(edited.nodes.size, 4);
  assert.equal(kinship(edited.nodes.get('3'), edited.nodes.get('1')), null);
  assert.throws(() => linkParent(data, '1', '3', 'parent'), /cycle/);
  assert.throws(() => linkParent(draft, '3', '1', 'parent'), /distinct/);
  assert.throws(() => linkParent(draft, '1', '1', 'parent'), /distinct/);
});

test('diacritics, multiple scripts and story provenance survive export', () => {
  const data = indexTree({ people: [{ id: '1', name: 'José Ngā', aliases: ['Λένα','春风'] }] });
  const lookup = makeSearch(data.nodes.values());
  for (const name of ['Jose Nga','José', 'Λένα', '春风']) assert.equal(lookup(name)[0]?.id, '1');
  const info = { id: '1', name: 'Māia', story: 'The bridge', source: 'Aunt, 2023', question: 'In which village?' };
  const updated = savePerson(data, info).tree;
  const loaded = indexTree(exportTree(updated)).root;
  for (const [key,value] of Object.entries(info)) assert.equal(loaded[key], value);
  assert.equal(data.root.name, 'José Ngā');
});

const branches = JSON.parse(readFileSync(new URL('../docs/v0.3.0/examples/family.branches.json', import.meta.url), 'utf8'));

test('the bilingual example offers both grandparents and keeps family terms directional', () => {
  const family = indexTree(exportTree(indexTree(branches)));
  const [a,b] = ['demo-west','demo-east'].map(id => family.nodes.get(id));
  const route = kinship(a,b);
  assert.deepEqual(route.choices.map(p => p.id), ['grand-a','grand-b']);
  assert.equal(relationship(route, 'zh'), '同辈堂表亲');
  assert.equal(relationship(kinship(b,a,route.choices[1]), 'en'), 'First cousins');
  assert.deepEqual(family.terms.map(t => [t.from,t.to,t.label]), [[a.id,b.id,'诺诺'],[b.id,a.id,'Hehe']]);
  assert.equal(removePerson(family,a.id).terms.length,0);
  assert.throws(() => indexTree({ ...branches, terms:[{from:a.id,to:'missing',label:'unknown'}] }), /term/);
});

test('only the selected path contributes to a label, with no blood claim for a step or adoptive path', () => {
  const family = indexTree(branches);
  const viaAdoption = kinship(family.nodes.get('pending'),family.nodes.get('demo-east'));
  assert.equal(relationship(viaAdoption,'zh'),'家庭关系');
  assert.equal(relationship(viaAdoption,'en'),'Family connection');
  assert.equal(relationship(kinship(family.nodes.get('grand-b'),family.nodes.get('demo-east')),'zh'),'祖孙');
  assert.equal(kinship(family.nodes.get('grand-a'),family.nodes.get('grand-b')),null);
});

test('a provisional name can be completed without breaking its existing link', () => {
  const family = indexTree(branches);
  const person = family.nodes.get('pending');
  assert.equal(person.provisional,true);
  const revised = savePerson(family,{ ...person, name:'江禾', provisional:false }).tree;
  const saved = indexTree(exportTree(revised)).nodes.get('pending');
  assert.ok(!saved.provisional);
  assert.equal(saved.name,'江禾');
  assert.equal(saved.parent.id,'grand-b');
  assert.equal(saved.parentRole,'adoptive');
  assert.equal(saved.question,person.question);
  assert.equal(person.name,'阿禾姨');
});

test('cousin degree and generation difference come from links, never visual row offsets', () => {
  const altered = structuredClone(sample);
  altered.root.children[0].generation = 7;
  const data = indexTree(altered);
  const relative = (a,b) => kinship(data.nodes.get(a),data.nodes.get(b));
  assert.equal(relationship(relative('demo-west','demo-east'),'en'),'Second cousins');
  assert.equal(relationship(relative('demo-west','cloud'),'en'),'First cousins once removed');
  assert.equal(relationship(relative('cloud','demo-west'),'zh'),'旁系亲属 · 相差 1 辈');
  assert.equal(relationship(relative('west','founder'),'zh'),'亲子');
});

test('original nested notes, terms and stories survive editing and flat export', () => {
  const copy = addRelatedPerson(tree,'demo-east','parent',{name:'Lee',parentRole:'step'}).tree;
  const loaded = indexTree(exportTree(copy));
  assert.deepEqual(loaded.terms,tree.terms);
  assert.equal(loaded.nodes.get('demo-east').story,tree.nodes.get('demo-east').story);
  assert.equal(relationship(kinship(loaded.nodes.get('demo-east'),loaded.nodes.get('demo-west')),'en'),'Second cousins');
  assert.equal(relationship(kinship(loaded.nodes.get('demo-east').parents[1],loaded.nodes.get('demo-east')),'en'),'Family connection');
});
