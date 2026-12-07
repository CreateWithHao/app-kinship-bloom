import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { importCsv, describeCsvError } from '../docs/csv.mjs';
import { indexTree, kinship, exportTree } from '../docs/model.mjs';

for (const lang of ['zh', 'en']) {
  test(`the ${lang} downloadable CSV template runs as a family tree`, () => {
    const bytes = readFileSync(new URL(`../docs/examples/family-template.${lang}.csv`, import.meta.url));
    assert.equal(bytes.subarray(0, 3).toString('hex'), 'efbbbf');
    const tree = indexTree(importCsv(bytes.toString('utf-8'), 'My family'));
    assert.equal(tree.title, 'My family');
    assert.equal(tree.nodes.size, 3);
    assert.equal(kinship(tree.nodes.get('P2'), tree.nodes.get('P3')).ancestor.id, 'P1');
  });
}

test('CSV accepts child-first rows, repeated names, roles and quoted multiline notes', () => {
  const text = 'name,id,parent_id,parent_role,aliases,notes\r\nAvery,P2,P1,mother,"A, Bee","Said ""hello"",\r\nthen left."\r\nAvery,P1,,,,\n';
  const tree = indexTree(importCsv(text, 'Family'));
  assert.equal(tree.nodes.get('P2').parent.id, 'P1');
  assert.equal(tree.nodes.get('P2').parentRole, 'mother');
  assert.deepEqual(tree.nodes.get('P2').aliases, ['A', 'Bee']);
  assert.equal(tree.nodes.get('P2').note, 'Said "hello",\nthen left.');
  assert.equal(indexTree(exportTree(tree)).nodes.size, 2);
});

test('CSV explains the exact line when references or structure are invalid', () => {
  for (const [csv, line, match] of [
    ['编号,姓名\nP1,甲\nP1,乙', 3, /重复/],
    ['id,name,parent_id\nP1,A,P3', 2, /找不到/],
    ['id,name,parent_id\nP1,A,P2\nP2,B,P1', 2, /循环/],
    ['id,name\nP2,', 2, /姓名/],
    ['id,name,photo\nP2,A,url', 1, /表头/],
    ['id,name\nP2,"unfinished', 2, /引号/],
    ['id,name,parent_role\nP2,A,mother', 2, /上级关系/]
  ]) {
    assert.throws(() => importCsv(csv), error => {
      const message = describeCsvError(error, 'zh');
      assert.match(message, new RegExp(`第 ${line} 行`));
      assert.match(message, match);
      return true;
    });
  }
});
