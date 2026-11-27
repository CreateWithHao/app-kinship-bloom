import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { indexTree, kinship, makeSearch, exportTree, savePerson } from '../docs/model.mjs';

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
