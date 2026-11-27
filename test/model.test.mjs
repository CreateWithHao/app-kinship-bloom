import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { indexTree, kinship, makeSearch, exportTree, savePerson, addRelatedPerson, removePerson } from '../docs/model.mjs';

const sample = JSON.parse(readFileSync(new URL('../docs/examples/family.json', import.meta.url), 'utf8'));
const english = JSON.parse(readFileSync(new URL('../docs/examples/family.en.json', import.meta.url), 'utf8'));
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

test('a self-first tree accepts one parent and multiple children, then round trips', () => {
  let data = indexTree({ flower: 'lotus', focusId: 'me', people: [{ id: 'me', name: 'Me' }] });
  const add = (anchor, direction, name, parentRole) => {
    const added = addRelatedPerson(data, anchor, direction, { name, parentRole });
    data = added.tree;
    return added.person.id;
  };
  assert.throws(() => add('me', 'parent', 'Unknown relation'), /father or mother/);
  const parent = add('me', 'parent', 'Mother', 'mother');
  assert.throws(() => add('me', 'parent', 'Father', 'father'), /Only one parent/);
  const grand = add(parent, 'parent', 'Grandparent', 'father');
  const child = add('me', 'child', 'Child');
  const sibling = add('me', 'child', 'Sibling');
  const loaded = indexTree(exportTree(data));
  const at = id => loaded.nodes.get(id);
  assert.equal(loaded.root.id, 'me');
  assert.deepEqual(at('me').parents.map(person => person.id), [parent]);
  assert.equal(at('me').parentRole, 'mother');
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
  assert.throws(() => addRelatedPerson(next, 'me', 'parent', { name: 'C', parentRole: 'father' }), /Only one parent/);
  assert.throws(() => addRelatedPerson(tree, 'demo-west', 'parent', { name: 'C', parentRole: 'mother' }), /Only one parent/);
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
