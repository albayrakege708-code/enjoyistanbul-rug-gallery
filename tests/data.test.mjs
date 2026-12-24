import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { RUGS, STORE_INFO, getRugById } from '../shared/rugs.mjs';
import { ARTICLES, getArticleById } from '../shared/articles.mjs';

const publicDir = path.resolve(process.cwd(), 'public');

test('catalog contains 8 curated Enjoy Istanbul rugs with complete bilingual data', () => {
  assert.equal(RUGS.length, 8);
  const left = RUGS.filter((r) => r.gallerySlot.wall === 'left');
  const right = RUGS.filter((r) => r.gallerySlot.wall === 'right');
  assert.equal(left.length, 4);
  assert.equal(right.length, 4);

  const skus = new Set();
  for (const rug of RUGS) {
    assert.ok(!skus.has(rug.sku), `Duplicate SKU ${rug.sku}`);
    skus.add(rug.sku);
    assert.ok(rug.title.tr && rug.title.en);
    assert.ok(rug.region.tr && rug.region.en);
    assert.ok(rug.productUrl.startsWith('https://www.enjoyistanbul.com/'));
    assert.ok(rug.widthCm > 0 && rug.heightCm > 0);
    assert.ok(rug.priceUsd > 0);
    assert.ok(rug.motifs.length >= 3, `${rug.id} should have at least 3 motifs`);
    for (const m of rug.motifs) {
      assert.ok(m.x >= 0.08 && m.x <= 0.92, `motif ${m.id} x out of bounds`);
      assert.ok(m.y >= 0.08 && m.y <= 0.92, `motif ${m.id} y out of bounds`);
      assert.ok(m.name.tr && m.name.en && m.meaning.tr && m.meaning.en);
    }
    const imgPath = path.join(publicDir, rug.image.replace(/^\//, ''));
    const detailPath = path.join(publicDir, rug.detailImage.replace(/^\//, ''));
    assert.ok(fs.existsSync(imgPath), `Missing primary image ${imgPath}`);
    assert.ok(fs.existsSync(detailPath), `Missing detail image ${detailPath}`);
  }
  assert.equal(getRugById('milas-260241')?.sku, '260241');
  assert.equal(getRugById('nonexistent'), null);
});

test('editorial blog has 4 bilingual essays linked to real rugs', () => {
  assert.equal(ARTICLES.length, 4);
  for (const article of ARTICLES) {
    assert.ok(article.title.tr && article.title.en);
    assert.ok(article.sections.length >= 2);
    assert.ok(article.linkedRugIds.length >= 2);
    for (const rid of article.linkedRugIds) {
      assert.ok(getRugById(rid), `Broken rug link ${rid} in ${article.id}`);
    }
    const coverPath = path.join(publicDir, article.coverImage.replace(/^\//, ''));
    assert.ok(fs.existsSync(coverPath), `Missing cover image ${coverPath}`);
  }
  assert.equal(getArticleById('anadolu-motiflerinin-gizli-dili')?.linkedRugIds[0], 'milas-260241');
});

test('store metadata matches Enjoy Istanbul Sirkeci details', () => {
  assert.equal(STORE_INFO.whatsappNumber, '905362621799');
  assert.equal(STORE_INFO.email, 'info@enjoyistanbul.com');
  assert.ok(STORE_INFO.address.includes('Sirkeci'));
});
