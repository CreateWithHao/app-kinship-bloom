const columns = {
  编号: 'id', 姓名: 'name', 上级编号: 'parent_id', 上级关系: 'parent_role', 别名: 'aliases', 备注: 'notes',
  id: 'id', name: 'name', parent_id: 'parent_id', parent_role: 'parent_role', aliases: 'aliases', notes: 'notes'
};
const roles = { 父亲: 'father', 母亲: 'mother', father: 'father', mother: 'mother' };

class CsvError extends Error {
  constructor(code, line, value = '') {
    super(code);
    Object.assign(this, { line, value });
  }
}

// Comma-delimited UTF-8 CSV: quoted cells support commas, quotes and newlines.
function readRows(source) {
  const text = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const rows = [];
  let cells = [], field = '', state = 'start', line = 1, startLine = 1;
  function finishCell() { cells.push(field); field = ''; state = 'start'; }
  function finishRow() {
    finishCell();
    if (cells.some(cell => cell.trim())) rows.push({ cells, line: startLine });
    cells = [];
    startLine = line + 1;
  }
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (state === 'quoted') {
      if (char === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (char === '"') state = 'closed';
      else field += char;
    } else if (char === ',') finishCell();
    else if (char === '\n') finishRow();
    else if (char === '"' && state === 'start') state = 'quoted';
    else if (char === '"' || state === 'closed') throw new CsvError('quote', line);
    else { field += char; state = 'plain'; }
    if (char === '\n') line++;
  }
  if (state === 'quoted') throw new CsvError('quote', line);
  if (cells.length || field || state === 'closed') finishRow();
  return rows;
}

export function importCsv(source, title) {
  const [header, ...rows] = readRows(source);
  if (!header) throw new CsvError('headers', 1);
  const keys = header.cells.map(cell => {
    const label = cell.trim().toLowerCase();
    if (!Object.hasOwn(columns, label)) throw new CsvError('column', header.line, label);
    return columns[label];
  });
  if (!['id', 'name'].every(key => keys.includes(key)) || new Set(keys).size !== keys.length) {
    throw new CsvError('headers', header.line);
  }
  if (!rows.length) throw new CsvError('empty', header.line + 1);
  const byId = new Map();
  for (const { cells, line } of rows) {
    if (cells.length > keys.length) throw new CsvError('width', line);
    const row = Object.fromEntries(keys.map((key, index) => [key, cells[index]?.trim() ?? '']));
    const { id, name, parent_id: parent, parent_role: role, aliases, notes } = row;
    if (!/^[a-z\d_-]+$/i.test(id ?? '')) throw new CsvError('id', line, id);
    if (!name) throw new CsvError('name', line);
    if (byId.has(id)) throw new CsvError('duplicate', line, id);
    if (role && (!parent || !Object.hasOwn(roles, role.toLowerCase()))) throw new CsvError('role', line, role);
    const person = { id, name };
    if (parent) person.parents = [parent];
    if (role) person.parentRole = roles[role.toLowerCase()];
    if (aliases) person.aliases = aliases.split(/[|、，,]/).map(text => text.trim()).filter(Boolean);
    if (notes) person.note = notes;
    byId.set(id, { person, parent, line });
  }
  const verified = new Set();
  for (const entry of byId.values()) {
    const branch = new Set();
    let current = entry;
    while (current && !verified.has(current)) {
      if (branch.has(current)) throw new CsvError('cycle', current.line, current.person.id);
      branch.add(current);
      const next = byId.get(current.parent);
      if (current.parent && !next) throw new CsvError('parent', current.line, current.parent);
      current = next;
    }
    for (const item of branch) verified.add(item);
  }
  return { title, people: [...byId.values()].map(entry => entry.person) };
}

export function describeCsvError(error, lang) {
  if (!(error instanceof CsvError)) return lang === 'zh' ? '请将表格另存为 CSV UTF-8 后重试。' : 'Save the sheet as CSV UTF-8 and try again.';
  const { message: code, line, value } = error;
  const zh = {
    quote: '引号不配对，请用表格软件重新另存为 CSV。', headers: '表头须有「编号」和「姓名」，且不可重复。',
    column: `不认识表头「${value}」，请保留模板表头。`, empty: '还没有人物记录。', width: '列数超过表头，请用表格软件另存为 CSV。',
    id: '编号只能用字母、数字、下划线或短横线，例如 P1。', name: '请填写姓名。',
    duplicate: `编号「${value}」重复。`, role: '有上级编号时，上级关系只能留空或填「父亲」或「母亲」。',
    parent: `找不到上级编号「${value}」，请填写同表中一个人的编号。`, cycle: `编号「${value}」的上级关系形成循环。`
  };
  const en = {
    quote: 'Unmatched quotes. Save the sheet as CSV again.', headers: 'The header needs id and name, with no repeated columns.',
    column: `Unknown column “${value}”. Use the template headers.`, empty: 'Add at least one person.', width: 'More cells than headers. Save the sheet as CSV again.',
    id: 'Use letters, numbers, underscores or dashes for the ID, e.g. P1.', name: 'Enter a name.',
    duplicate: `ID “${value}” appears twice.`, role: 'With a parent ID, use father or mother, or leave the role blank.',
    parent: `Parent ID “${value}” was not found. Use one ID from this file.`, cycle: `The parent chain loops back to “${value}”.`
  };
  return lang === 'zh' ? `第 ${line} 行：${zh[code]}` : `Line ${line}: ${en[code]}`;
}
