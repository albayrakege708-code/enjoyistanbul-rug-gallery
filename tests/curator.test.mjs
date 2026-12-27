import test from 'node:test';
import assert from 'node:assert/strict';
import { buildEscalationLinks, answerCuratorQuestion } from '../shared/curatorEngine.mjs';
import { getRugById } from '../shared/rugs.mjs';

test('buildEscalationLinks encodes rug title, SKU, and question for WhatsApp and email', () => {
  const milas = getRugById('milas-260241');
  const links = buildEscalationLinks({
    rug: milas,
    locale: 'tr',
    question: 'Kargo süresi nedir?',
  });
  assert.ok(links.whatsappUrl.startsWith('https://wa.me/905362621799?text='));
  assert.ok(decodeURIComponent(links.whatsappUrl).includes('#260241'));
  assert.ok(decodeURIComponent(links.whatsappUrl).includes('Kargo süresi nedir?'));
  assert.ok(links.emailUrl.startsWith('mailto:info@enjoyistanbul.com?subject='));
});

test('answerCuratorQuestion answers Turkish motif queries using rug metadata', async () => {
  const res = await answerCuratorQuestion({
    rugId: 'milas-260241',
    locale: 'tr',
    message: 'Bu halıdaki motifler ne anlama geliyor?',
  });
  assert.ok(res.reply.includes('Üçlü Göbek Madalyon'));
  assert.ok(res.reply.includes('Bordür Yıldızı'));
  assert.equal(res.suggestedFollowUps.length, 3);
  assert.ok(res.escalation.whatsappUrl.includes('905362621799'));
});

test('answerCuratorQuestion highlights Hakan Bey escalation on pricing or dissatisfaction', async () => {
  const trRes = await answerCuratorQuestion({
    rugId: 'dosemealti-261002',
    locale: 'tr',
    message: 'Cevap yeterli olmadı, fiyat ve rezervasyon için Hakan Bey ile görüşebilir miyim?',
  });
  assert.equal(trRes.shouldHighlightEscalation, true);
  assert.ok(trRes.reply.includes('8,250') || trRes.reply.includes('Hakan'));

  const enRes = await answerCuratorQuestion({
    rugId: 'kars-220185',
    locale: 'en',
    message: 'How should I care for this kilim in a sunny room?',
  });
  assert.ok(enRes.reply.includes('Conservation & Care'));
  assert.ok(enRes.escalation.whatsappUrl.includes('905362621799'));
});

test('answerCuratorQuestion supports Malatya (#250758) and Tülü (#160145) in TR and EN', async () => {
  const malatyaTr = await answerCuratorQuestion({
    rugId: 'malatya-250758',
    locale: 'tr',
    message: 'Malatya yolluğunun motifleri ve kökeni nedir?',
  });
  assert.ok(malatyaTr.reply.includes('Çeyrek Bölünmüş Göbek') || malatyaTr.reply.includes('Malatya'));
  assert.ok(decodeURIComponent(malatyaTr.escalation.whatsappUrl).includes('#250758'));

  const tuluEn = await answerCuratorQuestion({
    rugId: 'tulu-160145',
    locale: 'en',
    message: 'Is this Tülü dyed naturally? Can I speak to Hakan Bey about shipping?',
  });
  assert.ok(tuluEn.reply.length > 30);
  assert.ok(decodeURIComponent(tuluEn.escalation.whatsappUrl).includes('#160145'));
  assert.equal(tuluEn.shouldHighlightEscalation, true);
});

