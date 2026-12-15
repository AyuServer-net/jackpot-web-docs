import assert from 'node:assert/strict';
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = path => readFileSync(join(root, path), 'utf8');
const drafts = ['jobs', 'phone-mail', 'vehicles-housing'].map(name =>
  join('docs', 'jackpot', 'play', name + '.md'));

test('unreleased guides are preserved as drafts and omitted from public copy', () => {
  for (const path of drafts) {
    // Private drafts are intentionally absent in the public repository.
    if (!existsSync(join(root, path))) continue;
    assert.match(read(path), /^---\r?\ndraft: true\r?\n[\s\S]*?\r?\n---\r?\n[\s\S]*\S/, path);
  }
  for (const dir of ['docs', 'src/pages', 'src/components']) {
    for (const file of readdirSync(resolve(root, dir), {recursive: true})) {
      const path = join(dir, file);
      if (drafts.includes(path) || !/\.(mdx?|jsx?|json)$/.test(file)) continue;
      const copy = read(path);
      assert.doesNotMatch(copy, /仕事|バイト|ゲーム内メール|車両|住宅|ガレージ|実績|ランキング|ローン|SerqOS|Phone/i, path);
      assert.doesNotMatch(copy, /(?:jobs|phone-mail|vehicles-housing)\.md|\/play\/(?:jobs|phone-mail|vehicles-housing)|portal\.ayuserver\.net\/(?:jobs|economy|vehicles|rankings|achievements|mail)/, path);
      for (const line of copy.split('\n')) {
        if (/VeloCITY/i.test(line)) assert.match(line, /VeloCITY.*準備中/, path);
        assert.doesNotMatch(line, /Shop|ショップ/i, path);
      }
    }
  }
});

test('Market distinguishes suspended purchasing from Public-only item handling', () => {
  const market = read('docs/jackpot/web/market.md');
  assert.match(market, /購入は停止中/);
  assert.match(market, /出品・出品の取消.*Public のみ/);
  assert.match(market, /購入品・取消品の受取.*Public のみ/);
  assert.match(market, /購入（取引開始後）.*Public・Life・Resource/);
});
