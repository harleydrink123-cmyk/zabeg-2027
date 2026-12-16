import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

function prepare(sql) {
  return sql
    .replace(/create extension if not exists pgcrypto;\s*/gi, '')
    .replace(/notify pgrst, 'reload schema';\s*/gi, '')
    .split(/\r?\n/)
    .filter((line) => !line.trimStart().startsWith('\\'))
    .join('\n');
}

const stub = prepare(await readFile('supabase/tests/stub.sql', 'utf8'));
const schema = prepare(await readFile('supabase/schema.sql', 'utf8'));
const test = prepare(await readFile('supabase/tests/test.sql', 'utf8'));

const db = new PGlite();
try {
  await db.exec(stub);
  console.log('stub ok');
  await db.exec(schema);
  console.log('schema 1 ok');
  await db.exec(schema);
  console.log('schema 2 ok (idempotent)');
  const result = await db.exec(test);
  console.log('test exec returned', Array.isArray(result) ? result.length : typeof result);
  const final = await db.query("select 'ALL TESTS PASSED' as result");
  console.log(final.rows);
} catch (error) {
  console.error('FAILED:', error.message);
  if (error.position) console.error('position', error.position);
  process.exitCode = 1;
} finally {
  await db.close();
}
