import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOMS, getRoomById } from '../shared/rooms.mjs';
import { RUGS, STORE_INFO, getRugById, getRugsByRoomId } from '../shared/rugs.mjs';
import {
  ARTICLES,
  CURATOR_LETTER,
  DYE_ATLAS,
  MOTIF_LEXICON,
  getArticleById,
} from '../shared/articles.mjs';

const publicDir = path.resolve(process.cwd(), 'public');

test('four regional rooms map cleanly to all 10 curated rugs and cover photography', () => {
  assert.equal(ROOMS.length, 4);
  const seenRugIds = new Set();

  for (const room of ROOMS) {
    assert.ok(room.title.tr && room.title.en);
    assert.ok(room.subtitle.tr && room.subtitle.en);
    assert.ok(room.architectureNote.tr && room.architectureNote.en);
    assert.ok(room.lightingNote.tr && room.lightingNote.en);
    assert.ok(getRoomById(room.prevRoomId), `Missing prevRoomId ${room.prevRoomId}`);
    assert.ok(getRoomById(room.nextRoomId), `Missing nextRoomId ${room.nextRoomId}`);
    assert.ok(room.artifacts.length >= 2, `${room.id} should include shop artifacts`);
    for (const art of room.artifacts) {
      assert.ok(art.name.tr && art.name.en);
      assert.ok(art.url.startsWith('https://www.enjoyistanbul.com/'));
    }

    const coverPath = path.join(publicDir, room.coverImage.replace(/^\//, ''));
    assert.ok(fs.existsSync(coverPath), `Missing room cover ${coverPath}`);

    const roomRugs = getRugsByRoomId(room.id);
    assert.equal(roomRugs.length, room.rugIds.length);
    for (const rid of room.rugIds) {
      assert.ok(!seenRugIds.has(rid), `Rug ${rid} assigned to multiple rooms`);
      seenRugIds.add(rid);
      const rug = getRugById(rid);
      assert.ok(rug, `Missing rug ${rid} in room ${room.id}`);
      assert.equal(rug.roomId, room.id);
    }
  }

  assert.equal(seenRugIds.size, RUGS.length);
  assert.equal(getRoomById('nonexistent'), null);
});

test('catalog contains 10 curated Enjoy Istanbul rugs with complete bilingual data', () => {
  assert.equal(RUGS.length, 10);

  const skus = new Set();
  for (const rug of RUGS) {
    assert.ok(!skus.has(rug.sku), `Duplicate SKU ${rug.sku}`);
    skus.add(rug.sku);
    assert.ok(getRoomById(rug.roomId), `Invalid roomId ${rug.roomId} for ${rug.id}`);
    assert.ok(rug.roomSlot && ['left', 'right'].includes(rug.roomSlot.wall));
    assert.equal(typeof rug.roomSlot.position, 'number');
    assert.ok(rug.title.tr && rug.title.en);
    assert.ok(rug.region.tr && rug.region.en);
    assert.ok(rug.productUrl.startsWith('https://www.enjoyistanbul.com/'));
    assert.ok(rug.widthCm > 0 && rug.heightCm > 0);
    assert.ok(rug.priceUsd > 0);
    assert.ok(rug.motifs.length >= 3, `${rug.id} should have at least 3 motifs`);
    for (const m of rug.motifs) {
      assert.ok(m.x >= 0.08 && m.x <= 0.92, `motif ${m.id} x out of bounds: ${m.x}`);
      assert.ok(m.y >= 0.08 && m.y <= 0.92, `motif ${m.id} y out of bounds: ${m.y}`);
      assert.ok(m.name.tr && m.name.en && m.meaning.tr && m.meaning.en);
    }
    const imgPath = path.join(publicDir, rug.image.replace(/^\//, ''));
    const detailPath = path.join(publicDir, rug.detailImage.replace(/^\//, ''));
    assert.ok(fs.existsSync(imgPath), `Missing primary image ${imgPath}`);
    assert.ok(fs.existsSync(detailPath), `Missing detail image ${detailPath}`);
  }
  assert.equal(getRugById('milas-260241')?.sku, '260241');
  assert.equal(getRugById('malatya-250758')?.sku, '250758');
  assert.equal(getRugById('tulu-160145')?.sku, '160145');
  assert.equal(getRugById('nonexistent'), null);
});

test('living magazine includes curator letter, 5 rules, dye atlas, motif lexicon, and 4 essays', () => {
  assert.equal(CURATOR_LETTER.signature, 'Hakan Albayrak');
  assert.equal(CURATOR_LETTER.goldenRules.length, 5);
  assert.ok(fs.existsSync(path.join(publicDir, CURATOR_LETTER.image.replace(/^\//, ''))));
  for (const rule of CURATOR_LETTER.goldenRules) {
    assert.ok(rule.title.tr && rule.title.en && rule.body.tr && rule.body.en);
    assert.ok(getRugById(rule.rugId), `Broken rule rug link ${rule.rugId}`);
  }

  assert.equal(DYE_ATLAS.length, 5);
  for (const dye of DYE_ATLAS) {
    assert.ok(dye.hex.startsWith('#') && dye.latin && dye.name.tr && dye.name.en);
    assert.ok(dye.rugIds.length >= 2);
    for (const rid of dye.rugIds) {
      assert.ok(getRugById(rid), `Broken dye atlas rug link ${rid} in ${dye.id}`);
    }
  }

  assert.equal(MOTIF_LEXICON.length, 6);
  for (const motif of MOTIF_LEXICON) {
    assert.ok(motif.svgKey && motif.name.tr && motif.name.en);
    assert.ok(getRugById(motif.rugId), `Broken motif lexicon rug link ${motif.rugId}`);
  }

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
