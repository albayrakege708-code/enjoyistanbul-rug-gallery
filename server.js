import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOMS } from './shared/rooms.mjs';
import { RUGS } from './shared/rugs.mjs';
import { ARTICLES, CURATOR_LETTER, DYE_ATLAS, MOTIF_LEXICON } from './shared/articles.mjs';
import { answerCuratorQuestion } from './shared/curatorEngine.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.join(__dirname, 'dist');

const app = express();
app.use(express.json({ limit: '32kb' }));

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    rooms: ROOMS.length,
    rugs: RUGS.length,
    articles: ARTICLES.length,
  });
});

app.get('/api/rooms', (_req, res) => {
  res.json({ rooms: ROOMS });
});

app.get('/api/rugs', (_req, res) => {
  res.json({ rugs: RUGS });
});

app.get('/api/articles', (_req, res) => {
  res.json({
    articles: ARTICLES,
    curatorLetter: CURATOR_LETTER,
    dyeAtlas: DYE_ATLAS,
    motifLexicon: MOTIF_LEXICON,
  });
});

app.post('/api/curator', async (req, res) => {
  try {
    const rawMessage = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!rawMessage) {
      return res.status(400).json({ error: 'message is required' });
    }
    const locale = req.body?.locale === 'en' ? 'en' : 'tr';
    const rugId = typeof req.body?.rugId === 'string' ? req.body.rugId : null;
    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-6) : [];

    const result = await answerCuratorQuestion({
      rugId,
      locale,
      message: rawMessage.slice(0, 600),
      history,
    });

    return res.json(result);
  } catch (err) {
    console.error('Curator error:', err);
    return res.status(500).json({ error: 'Curator service temporarily unavailable' });
  }
});

app.use(
  express.static(distDir, {
    maxAge: '1h',
    setHeaders(res, filePath) {
      if (filePath.endsWith(`${path.sep}index.html`)) {
        res.setHeader('Cache-Control', 'no-cache');
        return;
      }
      if (
        filePath.includes(`${path.sep}rugs${path.sep}`) ||
        filePath.includes(`${path.sep}rooms${path.sep}`) ||
        filePath.includes(`${path.sep}editorial${path.sep}`) ||
        filePath.includes(`${path.sep}textures${path.sep}`) ||
        filePath.includes(`${path.sep}models${path.sep}`) ||
        filePath.includes(`${path.sep}env${path.sep}`) ||
        filePath.includes(`${path.sep}transcoders${path.sep}`)
      ) {
        res.setHeader('Cache-Control', 'public, max-age=604800');
      }
    },
  })
);

app.use((req, res, next) => {
  if (req.method === 'GET' && !req.path.startsWith('/api/')) {
    res.setHeader('Cache-Control', 'no-cache');
    return res.sendFile(path.join(distDir, 'index.html'));
  }
  next();
});

const port = Number(process.env.PORT || 8080);
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

if (process.argv[1] === __filename) {
  app.listen(port, host, () => {
    console.log(`Enjoy Istanbul Gallery listening on http://localhost:${port}`);
  });
}

export default app;
