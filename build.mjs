import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import config from './book.config.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CHAPTERS_DIR = path.join(__dirname, 'chapters');
const DATA_DIR = path.join(__dirname, 'data');

const args = new Set(process.argv.slice(2));
const STRICT_MODE = args.has('--strict');
const SAMPLE_TEST = args.has('--sample-test');

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stripMarkdownForWordCount(text) {
  return String(text)
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '$1')
    .replace(/\[\d+(?:\s*,\s*\d+)*\]/g, ' ')
    .replace(/[*_`~>|#]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function countWords(text) {
  const clean = stripMarkdownForWordCount(text);
  if (!clean) return 0;
  return clean.split(/\s+/).filter(Boolean).length;
}

function slugify(str) {
  return String(str)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 64);
}

function unquoteYaml(val) {
  const s = val.trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1).replace(/\\"/g, '"').replace(/\\'/g, "'");
  }
  return s;
}

function parseInlineArray(raw) {
  const inner = raw.trim().slice(1, -1).trim();
  if (!inner) return [];
  const items = [];
  let cur = '';
  let quote = null;
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (quote) {
      if (ch === '\\' && i + 1 < inner.length) {
        cur += inner[++i];
      } else if (ch === quote) {
        quote = null;
      } else {
        cur += ch;
      }
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === ',') {
      if (cur.trim()) items.push(unquoteYaml(cur));
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) items.push(unquoteYaml(cur));
  return items;
}

function parseFrontmatter(raw) {
  const cleanRaw = raw.replace(/^\uFEFF/, '');
  const m = cleanRaw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) {
    return { meta: {}, body: cleanRaw };
  }
  const yamlBlock = m[1];
  const body = m[2];
  const meta = {};
  const lines = yamlBlock.split(/\r?\n/);
  let currentArrayKey = null;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    if (currentArrayKey && /^\-\s+/.test(trimmed)) {
      meta[currentArrayKey].push(unquoteYaml(trimmed.replace(/^\-\s+/, '')));
      continue;
    }
    currentArrayKey = null;
    const kv = line.match(/^([A-Za-z0-9_]+)\s*:\s*(.*)$/);
    if (!kv) continue;
    const key = kv[1];
    const val = kv[2].trim();
    if (val === '') {
      meta[key] = [];
      currentArrayKey = key;
    } else if (val.startsWith('[') && val.endsWith(']')) {
      meta[key] = parseInlineArray(val);
    } else if (/^\d+$/.test(val)) {
      meta[key] = Number(val);
    } else {
      meta[key] = unquoteYaml(val);
    }
  }
  return { meta, body };
}

function splitSourcesSection(body) {
  const re = /\r?\n##\s+(?:Sources(?:\s*(?:&|and)\s*Further\s+Reading)?|Further\s+Reading|Bibliography)\s*\r?\n([\s\S]*)$/i;
  const m = body.match(re);
  if (!m) {
    return { proseMd: body.trim(), sourcesMd: '' };
  }
  const idx = m.index;
  return {
    proseMd: body.slice(0, idx).trim(),
    sourcesMd: m[1].trim()
  };
}

function cleanUrl(rawUrl) {
  let u = rawUrl.trim();
  while (/[.,;:!?]$/.test(u)) u = u.slice(0, -1);
  if (u.endsWith(')') && (u.match(/\(/g) || []).length < (u.match(/\)/g) || []).length) {
    u = u.slice(0, -1);
  }
  return u;
}

function parseSources(sourcesMd) {
  if (!sourcesMd) return [];
  const lines = sourcesMd.split(/\r?\n/);
  const entries = [];
  let current = null;

  for (const line of lines) {
    const itemMatch = line.match(/^\s*(\d+)\.\s+(.*)$/);
    if (itemMatch) {
      if (current) entries.push(current);
      current = { num: Number(itemMatch[1]), raw: itemMatch[2].trim() };
    } else if (current && line.trim()) {
      current.raw += ' ' + line.trim();
    }
  }
  if (current) entries.push(current);

  return entries.map((entry) => {
    const urls = [];
    // Extract markdown links [text](url)
    let displayText = entry.raw.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, (_, label, url) => {
      const cleaned = cleanUrl(url);
      if (!urls.includes(cleaned)) urls.push(cleaned);
      return label;
    });
    // Extract bare URLs
    const bareMatches = entry.raw.match(/https?:\/\/[^\s<>)\]]+/g) || [];
    for (const rawU of bareMatches) {
      const cleaned = cleanUrl(rawU);
      if (!urls.includes(cleaned)) urls.push(cleaned);
    }
    const html = renderInlineSimple(entry.raw);
    const plain = displayText.replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim();
    return {
      num: entry.num,
      raw: entry.raw,
      plain,
      html,
      primaryUrl: urls[0] || null,
      urls
    };
  });
}

function renderInlineSimple(text) {
  const tokens = [];
  let working = String(text);

  // Protect code spans
  working = working.replace(/`([^`]+)`/g, (_, code) => {
    const idx = tokens.length;
    tokens.push(`<code>${escapeHtml(code)}</code>`);
    return `\u0000TOK${idx}\u0000`;
  });

  // Protect markdown links
  working = working.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, (_, label, url) => {
    const idx = tokens.length;
    const cleaned = cleanUrl(url);
    tokens.push(`<a href="${escapeHtml(cleaned)}" target="_blank" rel="noopener noreferrer">${renderInlineEmphasis(escapeHtml(label))}</a>`);
    return `\u0000TOK${idx}\u0000`;
  });

  // Protect bare URLs
  working = working.replace(/(^|[\s(])(https?:\/\/[^\s<>)\]]+)/g, (_, prefix, url) => {
    const idx = tokens.length;
    const cleaned = cleanUrl(url);
    const trailing = url.slice(cleaned.length);
    tokens.push(`${escapeHtml(prefix)}<a href="${escapeHtml(cleaned)}" target="_blank" rel="noopener noreferrer">${escapeHtml(cleaned)}</a>${escapeHtml(trailing)}`);
    return `\u0000TOK${idx}\u0000`;
  });

  working = renderInlineEmphasis(escapeHtml(working));
  return working.replace(/\u0000TOK(\d+)\u0000/g, (_, idx) => tokens[Number(idx)]);
}

function renderInlineEmphasis(escaped) {
  return escaped
    .replace(/\*\*([^*]+?)\*\*/g, '<strong>$1</strong>')
    .replace(/__([^_]+?)__/g, '<strong>$1</strong>')
    .replace(/\*([^*]+?)\*/g, '<em>$1</em>')
    .replace(/(^|[\s(])_([^_]+?)_(?=[\s.,;:!?)]|$)/g, '$1<em>$2</em>');
}

function renderInline(text, chapterNum, sourcesMap, citeStats) {
  const tokens = [];
  let working = String(text);

  // 1. Protect code spans
  working = working.replace(/`([^`]+)`/g, (_, code) => {
    const idx = tokens.length;
    tokens.push(`<code>${escapeHtml(code)}</code>`);
    return `\u0000TOK${idx}\u0000`;
  });

  // 2. Protect markdown links [label](url) BEFORE citation matching
  working = working.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, (_, label, url) => {
    const idx = tokens.length;
    const cleaned = cleanUrl(url);
    tokens.push(`<a href="${escapeHtml(cleaned)}" target="_blank" rel="noopener noreferrer">${renderInlineEmphasis(escapeHtml(label))}</a>`);
    return `\u0000TOK${idx}\u0000`;
  });

  // 3. Convert numeric citations [n] or [n, m] into interactive badges
  working = working.replace(/\[(\d+(?:\s*,\s*\d+)*)\]/g, (_, group) => {
    const nums = group.split(/\s*,\s*/).map((s) => Number(s.trim())).filter((n) => Number.isFinite(n));
    const badges = nums.map((num) => {
      citeStats.totalRefs += 1;
      citeStats.referencedNums.add(num);
      const exists = sourcesMap.has(num);
      if (!exists) citeStats.missingNums.add(num);
      const cls = exists ? 'cite-badge' : 'cite-badge cite-missing';
      return `<button type="button" class="${cls}" data-ch="${chapterNum}" data-cite="${num}" title="Source ${num}">[${num}]</button>`;
    });
    const idx = tokens.length;
    tokens.push(`<span class="cite-group">${badges.join('')}</span>`);
    return `\u0000TOK${idx}\u0000`;
  });

  working = renderInlineEmphasis(escapeHtml(working));
  return working.replace(/\u0000TOK(\d+)\u0000/g, (_, idx) => tokens[Number(idx)]);
}

function splitTableRow(line) {
  let trimmed = line.trim();
  if (trimmed.startsWith('|')) trimmed = trimmed.slice(1);
  if (trimmed.endsWith('|')) trimmed = trimmed.slice(0, -1);
  return trimmed.split('|').map((cell) => cell.trim());
}

function isTableSeparator(line) {
  const trimmed = line.trim();
  if (!trimmed.includes('|') || !trimmed.includes('-')) return false;
  const cells = splitTableRow(trimmed);
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

function parseTableAlignments(line) {
  return splitTableRow(line).map((c) => {
    if (c.startsWith(':') && c.endsWith(':')) return 'center';
    if (c.endsWith(':')) return 'right';
    return 'left';
  });
}

function parseBlocks(proseMd, chapterNum, sourcesMap, citeStats) {
  const lines = proseMd.split(/\r?\n/);
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ type: 'hr', html: '<hr class="section-rule">', plain: '', wordCount: 0, weight: 8 });
      i++;
      continue;
    }

    // Headings (##, ###, ####; treat stray # as h2)
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.*)$/);
    if (headingMatch) {
      const level = Math.min(4, Math.max(2, headingMatch[1].length));
      const rawText = headingMatch[2].trim();
      const plain = stripMarkdownForWordCount(rawText);
      const id = `ch${chapterNum}-${slugify(plain)}`;
      const inlineHtml = renderInline(rawText, chapterNum, sourcesMap, citeStats);
      const wc = countWords(rawText);
      blocks.push({
        type: `h${level}`,
        level,
        id,
        title: plain,
        html: `<h${level} id="${id}" class="book-h${level}">${inlineHtml}</h${level}>`,
        plain,
        wordCount: wc,
        weight: wc + (level === 2 ? 28 : 16)
      });
      i++;
      continue;
    }

    // Blockquotes & Special Callouts ([!PRIMARY], [!DEBATE])
    if (trimmed.startsWith('>')) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      const firstLine = quoteLines[0] || '';
      const calloutMatch = firstLine.match(/^\[!(PRIMARY|DEBATE|NOTE|TIP|IMPORTANT)\]\s*(.*)$/i);

      if (calloutMatch) {
        const kind = calloutMatch[1].toUpperCase();
        const headerRaw = calloutMatch[2].trim();
        const bodyLines = quoteLines.slice(1);
        const bodyParas = [];
        let buf = [];
        for (const bl of bodyLines) {
          if (!bl.trim()) {
            if (buf.length) {
              bodyParas.push(buf.join(' '));
              buf = [];
            }
          } else {
            buf.push(bl.trim());
          }
        }
        if (buf.length) bodyParas.push(buf.join(' '));

        const badgeLabel = kind === 'PRIMARY' ? 'Primary Source' : kind === 'DEBATE' ? 'Historiographical Debate' : kind;
        const headerHtml = headerRaw ? renderInline(headerRaw, chapterNum, sourcesMap, citeStats) : '';
        const bodyHtml = bodyParas.map((p) => `<p>${renderInline(p, chapterNum, sourcesMap, citeStats)}</p>`).join('');
        const allRaw = [headerRaw, ...bodyParas].join(' ');
        const wc = countWords(allRaw);

        blocks.push({
          type: 'callout',
          calloutKind: kind.toLowerCase(),
          html: `<aside class="callout callout-${kind.toLowerCase()}"><div class="callout-eyebrow"><span class="callout-badge">${badgeLabel}</span>${headerHtml ? `<span class="callout-source">${headerHtml}</span>` : ''}</div><div class="callout-body">${bodyHtml}</div></aside>`,
          plain: stripMarkdownForWordCount(allRaw),
          wordCount: wc,
          weight: wc + 35
        });
      } else {
        const text = quoteLines.filter(Boolean).join(' ');
        const wc = countWords(text);
        blocks.push({
          type: 'blockquote',
          html: `<blockquote class="book-quote"><p>${renderInline(text, chapterNum, sourcesMap, citeStats)}</p></blockquote>`,
          plain: stripMarkdownForWordCount(text),
          wordCount: wc,
          weight: wc + 20
        });
      }
      continue;
    }

    // GFM Tables
    if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitTableRow(lines[i]);
      const alignments = parseTableAlignments(lines[i + 1]);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().includes('|') && lines[i].trim() !== '') {
        rows.push(splitTableRow(lines[i]));
        i++;
      }
      const thHtml = headers
        .map((h, idx) => `<th style="text-align:${alignments[idx] || 'left'}">${renderInline(h, chapterNum, sourcesMap, citeStats)}</th>`)
        .join('');
      const trHtml = rows
        .map((r) => {
          const tds = headers
            .map((_, idx) => `<td style="text-align:${alignments[idx] || 'left'}">${renderInline(r[idx] ?? '', chapterNum, sourcesMap, citeStats)}</td>`)
            .join('');
          return `<tr>${tds}</tr>`;
        })
        .join('');
      const rawTableText = [headers.join(' '), ...rows.map((r) => r.join(' '))].join(' ');
      const wc = countWords(rawTableText);

      blocks.push({
        type: 'table',
        html: `<div class="table-wrap"><table class="data-table"><thead><tr>${thHtml}</tr></thead><tbody>${trHtml}</tbody></table></div>`,
        plain: stripMarkdownForWordCount(rawTableText),
        wordCount: wc,
        weight: wc + 55
      });
      continue;
    }

    // Unordered or ordered lists
    if (/^([-*+]|\d+\.)\s+/.test(trimmed)) {
      const isOrdered = /^\d+\.\s+/.test(trimmed);
      const items = [];
      while (i < lines.length) {
        const lt = lines[i].trim();
        if (!lt) break;
        const mItem = lt.match(/^(?:[-*+]|\d+\.)\s+(.*)$/);
        if (mItem) {
          items.push(mItem[1].trim());
          i++;
        } else if (items.length && !/^(#{1,4}\s|>|\|)/.test(lt)) {
          items[items.length - 1] += ' ' + lt;
          i++;
        } else {
          break;
        }
      }
      const tag = isOrdered ? 'ol' : 'ul';
      const liHtml = items.map((item) => `<li>${renderInline(item, chapterNum, sourcesMap, citeStats)}</li>`).join('');
      const rawText = items.join(' ');
      const wc = countWords(rawText);
      blocks.push({
        type: 'list',
        html: `<${tag} class="book-list">${liHtml}</${tag}>`,
        plain: stripMarkdownForWordCount(rawText),
        wordCount: wc,
        weight: wc + 15
      });
      continue;
    }

    // Paragraph
    const paraLines = [];
    while (i < lines.length) {
      const lt = lines[i].trim();
      if (!lt) break;
      if (/^(#{1,4}\s|>|[-*+]\s|\d+\.\s|(-{3,}|\*{3,})$)/.test(lt)) break;
      if (lt.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) break;
      paraLines.push(lt);
      i++;
    }
    const paraText = paraLines.join(' ');
    const wc = countWords(paraText);
    blocks.push({
      type: 'paragraph',
      html: `<p>${renderInline(paraText, chapterNum, sourcesMap, citeStats)}</p>`,
      plain: stripMarkdownForWordCount(paraText),
      wordCount: wc,
      weight: wc
    });
  }

  return blocks;
}

function buildPlaceholderChapter(manifest) {
  const ch = manifest.chapter;
  const paragraphs = Array.from({ length: 14 }, (_, idx) => {
    const sec = Math.floor(idx / 3) + 1;
    const heading = idx % 3 === 0 ? `\n## ${ch}.${sec} ${manifest.title} — Section ${sec} (Draft Preview)\n\n` : '';
    return `${heading}This development preview holds space for Chapter ${ch} (${manifest.era}): *${manifest.title}*. When the historian-author completes \`chapters/ch${String(ch).padStart(2, '0')}.md\`, \`build.mjs\` automatically replaces this draft block with the full 3,600–4,200 word monograph chapter, quantitative tables, primary-source callouts, and verified bibliography [1].`;
  }).join('\n\n');

  return `---
book: ${config.id}
chapter: ${ch}
title: "${manifest.title}"
subtitle: "${manifest.subtitle}"
era: "${manifest.era}"
part: "${manifest.part}"
key_figures: ["Draft Pending"]
key_terms: ["Chapter ${ch} Preview"]
---

${paragraphs}

## Sources & Further Reading

1. Editorial Chapter Map & Monograph Specification, Chapter ${ch} (${manifest.era}). https://amirahmedimtiaz.github.io/${config.slug}/
`;
}

function buildSampleTestChapter(manifest) {
  const ch = manifest.chapter;
  const topicWords = manifest.title.split(/\s+/).concat(manifest.subtitle.split(/\s+/));
  const makePara = (secIdx, pIdx) => {
    const sentences = [];
    for (let s = 0; s < 6; s++) {
      sentences.push(
        `In section ${ch}.${secIdx} paragraph ${pIdx + 1}, empirical archival evidence across ${manifest.era} demonstrates how ${topicWords[(s + pIdx) % topicWords.length] || 'structural'} transformation reshaped output, institutions, and relative prices across ${manifest.part} [${((secIdx + pIdx + s) % 12) + 1}].`
      );
    }
    return sentences.join(' ');
  };

  const parts = [];
  for (let sec = 1; sec <= 5; sec++) {
    parts.push(`## ${ch}.${sec} Structural Mechanisms of ${manifest.title.split('&')[0].trim()} (${sec})`);
    parts.push(makePara(sec, 0));
    parts.push(makePara(sec, 1));
    if (sec === 1) {
      parts.push(`> [!PRIMARY] Archival Witness, *Contemporary Treatise* (${manifest.era.slice(0, 4)})\n> Precision measurement, workshop discipline, and capital coordination altered the material horizon of everyday production within a single generation [1][2].`);
    }
    if (sec === 2 || sec === 4) {
      parts.push(`| Period | Indicator | Baseline | Peak | Source |\n| :--- | :--- | :---: | :---: | :---: |\n| ${manifest.era} | Output Index | 100 | 485 | [3] |\n| ${manifest.era} | Real Efficiency | 1.0x | 6.4x | [4] |\n| ${manifest.era} | Share (%) | 14.2% | 62.8% | [5] |`);
    }
    if (sec === 3) {
      parts.push(`> [!DEBATE] Historiographical Debate: Continuity vs. Rupture in Chapter ${ch}\n> Revisionist quantitative estimates highlight gradual sectoral productivity gains, whereas institutional and technological historians emphasize sharp discontinuities in energy, capital intensity, and organizational scale [6][7].`);
    }
    parts.push(makePara(sec, 2));
    parts.push(makePara(sec, 3));
  }

  const sources = Array.from({ length: 12 }, (_, idx) => {
    const n = idx + 1;
    return `${n}. Scholar ${n}, *Monograph Study on ${manifest.title}* (University Press, ${1980 + n}). https://academic.example.edu/ch${ch}/source-${n}`;
  }).join('\n');

  return `---
book: ${config.id}
chapter: ${ch}
title: "${manifest.title}"
subtitle: "${manifest.subtitle}"
era: "${manifest.era}"
part: "${manifest.part}"
key_figures: ["Figure ${ch}A", "Figure ${ch}B", "Figure ${ch}C"]
key_terms: ["Term ${ch}A", "Term ${ch}B", "Term ${ch}C"]
---

${parts.join('\n\n')}

## Sources & Further Reading

${sources}
`;
}

function compileChapter(manifest, rawMd, isPlaceholder) {
  const { meta, body } = parseFrontmatter(rawMd);
  const { proseMd, sourcesMd } = splitSourcesSection(body);
  const sources = parseSources(sourcesMd);
  const sourcesMap = new Map(sources.map((s) => [s.num, s]));
  const citeStats = { totalRefs: 0, referencedNums: new Set(), missingNums: new Set() };

  const blocks = parseBlocks(proseMd, manifest.chapter, sourcesMap, citeStats);
  const wordCount = blocks.reduce((sum, b) => sum + b.wordCount, 0);
  const calloutCount = blocks.filter((b) => b.type === 'callout').length;
  const tableCount = blocks.filter((b) => b.type === 'table').length;
  const sections = blocks
    .filter((b) => b.type === 'h2')
    .map((b) => ({ id: b.id, title: b.title, page: null }));

  return {
    chapter: Number(meta.chapter || manifest.chapter),
    book: meta.book || config.id,
    title: meta.title || manifest.title,
    subtitle: meta.subtitle || manifest.subtitle,
    era: meta.era || manifest.era,
    part: meta.part || manifest.part,
    keyFigures: Array.isArray(meta.key_figures) ? meta.key_figures : [],
    keyTerms: Array.isArray(meta.key_terms) ? meta.key_terms : [],
    isPlaceholder,
    wordCount,
    readingMinutes: Math.max(1, Math.round(wordCount / 230)),
    tableCount,
    calloutCount,
    sourcesCount: sources.length,
    missingCitations: [...citeStats.missingNums].sort((a, b) => a - b),
    blocks,
    sections,
    sources
  };
}

function buildChapterUnits(ch) {
  const openerHtml = `
    <header class="chapter-opener">
      <div class="chapter-opener-meta">
        <span class="chapter-part-pill">${escapeHtml(ch.part)}</span>
        <span class="chapter-era-pill">${escapeHtml(ch.era)}</span>
      </div>
      <div class="chapter-number-label">Chapter ${ch.chapter}</div>
      <h1 class="chapter-title">${escapeHtml(ch.title)}</h1>
      <p class="chapter-subtitle">${escapeHtml(ch.subtitle)}</p>
      ${ch.isPlaceholder ? '<div class="draft-banner">Development Preview · Awaiting completed manuscript chapter</div>' : ''}
    </header>
  `;

  // Group headings with the following body block so no heading is ever orphaned
  const groupedBlocks = [];
  let pendingHeadings = [];
  let activeSection = ch.sections[0]?.title || ch.title;

  for (const b of ch.blocks) {
    if (b.type === 'h2' || b.type === 'h3' || b.type === 'h4' || b.type === 'hr') {
      if (b.type === 'h2') activeSection = b.title;
      pendingHeadings.push(b);
      continue;
    }
    const mergedHeadings = pendingHeadings;
    pendingHeadings = [];
    const hHtml = mergedHeadings.map((h) => h.html).join('');
    const hPlain = mergedHeadings.map((h) => h.plain).join(' ');
    const hWords = mergedHeadings.reduce((s, h) => s + h.wordCount, 0);
    const hWeight = mergedHeadings.reduce((s, h) => s + h.weight, 0);
    const h2Inside = mergedHeadings.find((h) => h.type === 'h2');

    // If this is a huge single paragraph (>460 words), split at sentence boundary for smoother pagination
    if (b.type === 'paragraph' && b.wordCount > 460 && !mergedHeadings.length) {
      const sentences = b.plain.split(/(?<=[.!?])\s+/);
      if (sentences.length >= 4) {
        const mid = Math.ceil(sentences.length / 2);
        // Fallback: keep HTML intact if splitting would break inline HTML/citations; only split raw html at </button>? Better: avoid corrupting HTML tags — keep atomic unless tiny unit count forces split!
      }
    }

    groupedBlocks.push({
      html: hHtml + b.html,
      plain: [hPlain, b.plain].filter(Boolean).join(' '),
      wordCount: hWords + b.wordCount,
      weight: hWeight + b.weight,
      sectionTitle: h2Inside ? h2Inside.title : activeSection,
      sectionIds: mergedHeadings.map((h) => h.id).filter(Boolean),
      hasDropCap: false
    });
  }

  if (pendingHeadings.length) {
    const last = groupedBlocks[groupedBlocks.length - 1];
    const hHtml = pendingHeadings.map((h) => h.html).join('');
    if (last) {
      last.html += hHtml;
    } else {
      groupedBlocks.push({
        html: hHtml,
        plain: pendingHeadings.map((h) => h.plain).join(' '),
        wordCount: pendingHeadings.reduce((s, h) => s + h.wordCount, 0),
        weight: 40,
        sectionTitle: activeSection,
        sectionIds: pendingHeadings.map((h) => h.id).filter(Boolean),
        hasDropCap: false
      });
    }
  }

  // Glue the chapter opener onto the very first grouped block so Page 1 of the chapter has title + opening prose
  if (groupedBlocks.length > 0) {
    groupedBlocks[0].html = openerHtml + `<div class="chapter-opening-flow">${groupedBlocks[0].html}</div>`;
    groupedBlocks[0].weight += 95; // Reserve visual breathing room for the chapter opener banner
    groupedBlocks[0].isChapterStart = true;
  } else {
    groupedBlocks.push({
      html: openerHtml,
      plain: ch.title,
      wordCount: 0,
      weight: 95,
      sectionTitle: ch.title,
      sectionIds: [],
      isChapterStart: true
    });
  }

  // Attach compact Chapter Sources endnote onto the last prose unit so no page ever has 0 prose words
  if (ch.sources.length > 0 && groupedBlocks.length > 0) {
    const itemsHtml = ch.sources
      .map((s) => `<li data-cite="${s.num}"><span class="endnote-num">[${s.num}]</span> ${s.html}</li>`)
      .join('');
    const sourcesHtml = `
      <section class="chapter-sources-endnote" aria-label="Chapter ${ch.chapter} Sources">
        <h3 class="endnote-heading">Chapter ${ch.chapter} Sources &amp; Further Reading</h3>
        <ol class="endnote-list">${itemsHtml}</ol>
      </section>
    `;
    const lastUnit = groupedBlocks[groupedBlocks.length - 1];
    lastUnit.html += sourcesHtml;
    lastUnit.weight += Math.min(180, Math.max(60, ch.sources.length * 8));
  }

  return groupedBlocks;
}

function hamiltonApportion(weights, caps, totalTarget) {
  const n = weights.length;
  const counts = new Array(n).fill(1);
  let remaining = totalTarget - n;
  if (remaining < 0) {
    throw new Error(`Too many chapters (${n}) for target pages (${totalTarget})`);
  }

  const totalWeight = weights.reduce((a, b) => a + b, 0) || 1;
  const quotas = weights.map((w, i) => {
    const ideal = Math.min(caps[i], Math.max(1, (w / totalWeight) * totalTarget));
    return { i, ideal, floor: Math.min(caps[i], Math.floor(ideal)) };
  });

  // Start from 1 page each, add up to floor where possible
  for (const q of quotas) {
    const add = Math.min(remaining, Math.max(0, q.floor - counts[q.i]));
    counts[q.i] += add;
    remaining -= add;
  }

  // Distribute remaining pages by largest remainder while respecting cap
  while (remaining > 0) {
    let bestIdx = -1;
    let bestScore = -Infinity;
    for (let i = 0; i < n; i++) {
      if (counts[i] >= caps[i]) continue;
      // Favor units that are below their ideal proportional share
      const ideal = (weights[i] / totalWeight) * totalTarget;
      const deficit = ideal - counts[i];
      if (deficit > bestScore) {
        bestScore = deficit;
        bestIdx = i;
      }
    }
    if (bestIdx === -1) break;
    counts[bestIdx] += 1;
    remaining -= 1;
  }

  return counts;
}

function dpPartitionUnits(units, k) {
  const n = units.length;
  if (k === 1) return [[0, n]];
  if (k >= n) {
    // One unit per page
    return Array.from({ length: n }, (_, i) => [i, i + 1]);
  }

  const prefix = new Array(n + 1).fill(0);
  for (let i = 0; i < n; i++) prefix[i + 1] = prefix[i] + units[i].weight;
  const target = prefix[n] / k;

  // dp[p][i] = min squared deviation partitioning first i units into p pages
  const INF = 1e18;
  const dp = Array.from({ length: k + 1 }, () => new Array(n + 1).fill(INF));
  const prev = Array.from({ length: k + 1 }, () => new Array(n + 1).fill(0));
  dp[0][0] = 0;

  for (let p = 1; p <= k; p++) {
    for (let i = p; i <= n - (k - p); i++) {
      for (let j = p - 1; j < i; j++) {
        const w = prefix[i] - prefix[j];
        const cost = dp[p - 1][j] + (w - target) * (w - target);
        if (cost < dp[p][i]) {
          dp[p][i] = cost;
          prev[p][i] = j;
        }
      }
    }
  }

  const slices = [];
  let cur = n;
  for (let p = k; p >= 1; p--) {
    const start = prev[p][cur];
    slices.unshift([start, cur]);
    cur = start;
  }
  return slices;
}

function paginateTo100(chapters) {
  const chapterUnits = chapters.map((ch) => buildChapterUnits(ch));
  const chapterWeights = chapterUnits.map((units) => units.reduce((s, u) => s + u.weight, 0));
  const chapterCaps = chapterUnits.map((units) => units.length);

  const pageAllocations = hamiltonApportion(chapterWeights, chapterCaps, 100);
  const pages = [];
  let globalPageNum = 1;

  for (let ci = 0; ci < chapters.length; ci++) {
    const ch = chapters[ci];
    const units = chapterUnits[ci];
    const k = pageAllocations[ci];
    const slices = dpPartitionUnits(units, k);

    ch.startPage = globalPageNum;
    ch.endPage = globalPageNum + slices.length - 1;
    ch.pageCount = slices.length;

    let runningSection = ch.sections[0]?.title || ch.title;

    for (let si = 0; si < slices.length; si++) {
      const [start, end] = slices[si];
      const sliceUnits = units.slice(start, end);
      const html = sliceUnits.map((u) => u.html).join('\n');
      const plainText = sliceUnits.map((u) => u.plain).filter(Boolean).join(' ');
      const wordCount = sliceUnits.reduce((s, u) => s + u.wordCount, 0);

      for (const u of sliceUnits) {
        if (u.sectionTitle && u.sectionTitle !== 'Sources & Further Reading') {
          runningSection = u.sectionTitle;
        }
        for (const sid of u.sectionIds) {
          const secObj = ch.sections.find((s) => s.id === sid);
          if (secObj && secObj.page === null) secObj.page = globalPageNum;
        }
      }

      pages.push({
        page: globalPageNum,
        chapter: ch.chapter,
        chapterTitle: ch.title,
        part: ch.part,
        era: ch.era,
        section: runningSection,
        isChapterStart: si === 0,
        isChapterEnd: si === slices.length - 1,
        wordCount,
        readingMinutes: Math.max(1, Math.round(wordCount / 230)),
        html,
        plainText
      });

      globalPageNum += 1;
    }

    for (const sec of ch.sections) {
      if (sec.page === null) sec.page = ch.startPage;
    }
  }

  return pages;
}

function buildMasterBibliography(chapters) {
  const map = new Map();
  for (const ch of chapters) {
    for (const src of ch.sources) {
      const key = src.primaryUrl
        ? src.primaryUrl.toLowerCase().replace(/\/$/, '')
        : src.plain.toLowerCase().slice(0, 120);
      if (!map.has(key)) {
        map.set(key, {
          id: `bib-${map.size + 1}`,
          plain: src.plain,
          html: src.html,
          primaryUrl: src.primaryUrl,
          urls: src.urls,
          domain: src.primaryUrl ? new URL(src.primaryUrl).hostname.replace(/^www\./, '') : null,
          occurrences: []
        });
      }
      const entry = map.get(key);
      entry.occurrences.push({
        chapter: ch.chapter,
        chapterTitle: ch.title,
        sourceNum: src.num,
        startPage: ch.startPage
      });
    }
  }
  return [...map.values()].sort((a, b) => a.plain.localeCompare(b.plain));
}

function buildIndex(chapters, pages) {
  const entryMap = new Map();

  const register = (term, kind, homeChapter) => {
    const clean = String(term).trim();
    if (!clean) return;
    const key = `${kind}:${clean.toLowerCase()}`;
    if (!entryMap.has(key)) {
      entryMap.set(key, {
        term: clean,
        kind, // 'figure' | 'term'
        homeChapters: new Set([homeChapter]),
        pages: new Set()
      });
    } else {
      entryMap.get(key).homeChapters.add(homeChapter);
    }
  };

  for (const ch of chapters) {
    for (const fig of ch.keyFigures) register(fig, 'figure', ch.chapter);
    for (const term of ch.keyTerms) register(term, 'term', ch.chapter);
  }

  const entries = [...entryMap.values()];
  for (const entry of entries) {
    const escaped = entry.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`\\b${escaped}\\b`, 'i');
    for (const p of pages) {
      if (re.test(p.plainText)) {
        entry.pages.add(p.page);
      }
    }
    // Always ensure at least home chapter startPage if term only appears in metadata
    if (entry.pages.size === 0) {
      for (const hc of entry.homeChapters) {
        const ch = chapters.find((c) => c.chapter === hc);
        if (ch?.startPage) entry.pages.add(ch.startPage);
      }
    }
  }

  return entries
    .map((e) => ({
      term: e.term,
      kind: e.kind,
      chapters: [...e.homeChapters].sort((a, b) => a - b),
      pages: [...e.pages].sort((a, b) => a - b)
    }))
    .sort((a, b) => a.term.localeCompare(b.term));
}

function renderIndexHtml(bookData) {
  const isIron = config.theme === 'iron-brass';
  const fontsHref = isIron
    ? 'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,400&family=Space+Grotesk:wght@500;600;700&display=swap'
    : 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=JetBrains+Mono:wght@400;500;600&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,500;0,8..60,600;1,8..60,400&display=swap';

  const tocHtml = bookData.chapters
    .map(
      (ch) => `
      <li>
        <a href="#page/${ch.startPage}">
          <span class="toc-num">Ch. ${ch.chapter}</span>
          <span class="toc-title">${escapeHtml(ch.title)}</span>
          <span class="toc-pages">pp. ${ch.startPage}–${ch.endPage}</span>
        </a>
      </li>`
    )
    .join('');

  const faviconSvg = isIron
    ? `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='10' fill='%231E242B'/><text x='32' y='44' font-size='38' text-anchor='middle' fill='%23B85023'>⚙</text></svg>`
    : `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='32' fill='%238C2323'/><text x='32' y='44' font-size='36' text-anchor='middle' fill='%23FAF6EE'>❦</text></svg>`;

  return `<!DOCTYPE html>
<html lang="en" data-theme="light" data-book-theme="${escapeHtml(config.theme)}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(config.title)} — ${escapeHtml(config.editionNote)}</title>
  <meta name="description" content="${escapeHtml(config.subtitle)}">
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,${faviconSvg}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="${fontsHref}" rel="stylesheet">
  <link rel="stylesheet" href="assets/styles.css">
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.7/dist/chart.umd.min.js" defer></script>
  <script src="data/book-bundle.js" defer></script>
  <script src="assets/app.js" defer></script>
</head>
<body>
  <a class="skip-link" href="#main-stage">Skip to book content</a>

  <header class="site-header" id="site-header">
    <div class="header-inner">
      <div class="brand-cluster">
        <button type="button" class="brand-link" data-nav="cover" aria-label="Return to Cover">
          <span class="brand-mark" aria-hidden="true">${isIron ? '⚙' : '❦'}</span>
          <span class="brand-text">
            <span class="brand-eyebrow">${escapeHtml(config.editionNote)}</span>
            <span class="brand-title">${escapeHtml(config.title)}</span>
          </span>
        </button>
      </div>

      <nav class="primary-nav" aria-label="Primary Views">
        <button type="button" class="nav-btn active" data-nav="cover">Cover &amp; TOC</button>
        <button type="button" class="nav-btn" data-nav="book">100-Page Folio</button>
        <button type="button" class="nav-btn" data-nav="chapter">Chapters</button>
        <button type="button" class="nav-btn" data-nav="atlas">Data Atlas</button>
        <button type="button" class="nav-btn" data-nav="timeline">Timeline</button>
        <button type="button" class="nav-btn" data-nav="bibliography">Bibliography</button>
        <button type="button" class="nav-btn" data-nav="index">Index</button>
      </nav>

      <div class="header-actions">
        <div class="search-trigger-wrap">
          <input type="search" id="global-search-input" class="search-input" placeholder="Search 100 pages…" aria-label="Search full book text">
        </div>
        <button type="button" id="theme-toggle" class="icon-btn" aria-label="Toggle Light/Dark archival theme" title="Toggle Light/Dark Mode">
          <span class="theme-icon">◐</span>
        </button>
        <button type="button" id="print-book-btn" class="icon-btn" aria-label="Print 100-page book" title="Print / Save PDF">
          ⎙
        </button>
        <a class="companion-pill" href="${escapeHtml(config.companion.url)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(config.companion.label)}">
          ${escapeHtml(config.companion.shortTitle)} ↗
        </a>
      </div>
    </div>
    <div class="reading-progress-track" aria-hidden="true">
      <div class="reading-progress-fill" id="reading-progress-fill"></div>
    </div>
  </header>

  <main id="main-stage" class="main-stage" tabindex="-1">
    <section id="view-cover" class="view-panel active">
      <div class="cover-hero">
        <div class="cover-ornament" aria-hidden="true">${isIron ? 'PLATE I–XII · MINERAL &amp; MECHANIC FOLIO' : 'ALDINE QUARTO · MMXXVI MONOGRAPH'}</div>
        <h1 class="cover-title">${escapeHtml(config.title)}</h1>
        <p class="cover-subtitle">${escapeHtml(config.subtitle)}</p>
        <div class="cover-cta-row">
          <button type="button" class="btn-primary" id="start-reading-btn">Open Page 1 of 100</button>
          <button type="button" class="btn-secondary" data-nav="atlas">Explore Data Atlas</button>
          <button type="button" class="btn-secondary" data-nav="timeline">Master Timeline</button>
        </div>
        <div class="cover-stats-grid" id="cover-stats-grid">
          <div class="stat-card"><span class="stat-val">${bookData.stats.totalWords.toLocaleString()}</span><span class="stat-lbl">Words</span></div>
          <div class="stat-card"><span class="stat-val">${bookData.stats.totalPages}</span><span class="stat-lbl">Numbered Pages</span></div>
          <div class="stat-card"><span class="stat-val">${bookData.chapters.length}</span><span class="stat-lbl">Chapters</span></div>
          <div class="stat-card"><span class="stat-val">${bookData.stats.uniqueSources}</span><span class="stat-lbl">Verified Sources</span></div>
          <div class="stat-card"><span class="stat-val">${bookData.stats.totalTables}</span><span class="stat-lbl">Data Tables</span></div>
          <div class="stat-card"><span class="stat-val">${bookData.charts.length}</span><span class="stat-lbl">Interactive Charts</span></div>
        </div>
      </div>

      <div class="cover-toc-container" id="cover-toc-container">
        <h2 class="section-banner">Table of Contents · Parts I–IV</h2>
        <div class="parts-grid" id="parts-grid"></div>
      </div>

      <noscript>
        <div class="noscript-toc">
          <h2>Chapters</h2>
          <ul>${tocHtml}</ul>
        </div>
      </noscript>
    </section>

    <section id="view-book" class="view-panel" hidden></section>
    <section id="view-chapter" class="view-panel" hidden></section>
    <section id="view-atlas" class="view-panel" hidden></section>
    <section id="view-timeline" class="view-panel" hidden></section>
    <section id="view-bibliography" class="view-panel" hidden></section>
    <section id="view-index" class="view-panel" hidden></section>
    <section id="view-search" class="view-panel" hidden></section>
  </main>

  <div id="cite-popover" class="cite-popover" role="dialog" aria-label="Source Citation" hidden>
    <div class="cite-popover-head">
      <span id="cite-popover-label">Source</span>
      <button type="button" id="cite-popover-close" aria-label="Close citation">×</button>
    </div>
    <div id="cite-popover-body" class="cite-popover-body"></div>
  </div>

  <div id="print-book-mount" class="print-only" aria-hidden="true"></div>

  <footer class="site-footer">
    <div class="footer-inner">
      <div>
        <strong>${escapeHtml(config.title)}</strong> · ${escapeHtml(config.editionNote)}
      </div>
      <div class="footer-links">
        <a href="${escapeHtml(config.companion.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(config.companion.label)} ↗</a>
      </div>
    </div>
  </footer>
</body>
</html>
`;
}

function main() {
  const chapters = [];
  const missingFiles = [];

  for (const manifest of config.chapterManifest) {
    const fileName = `ch${String(manifest.chapter).padStart(2, '0')}.md`;
    const filePath = path.join(CHAPTERS_DIR, fileName);

    if (SAMPLE_TEST) {
      chapters.push(compileChapter(manifest, buildSampleTestChapter(manifest), false));
    } else if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf8');
      chapters.push(compileChapter(manifest, raw, false));
    } else {
      missingFiles.push(fileName);
      if (STRICT_MODE) continue;
      chapters.push(compileChapter(manifest, buildPlaceholderChapter(manifest), true));
    }
  }

  if (STRICT_MODE) {
    const errors = [];
    if (missingFiles.length) {
      errors.push(`Missing chapter files: ${missingFiles.join(', ')}`);
    }
    for (const ch of chapters) {
      if (ch.wordCount < 3200) {
        errors.push(`Chapter ${ch.chapter} wordCount ${ch.wordCount} < 3200`);
      }
      if (ch.sourcesCount < 12) {
        errors.push(`Chapter ${ch.chapter} sourcesCount ${ch.sourcesCount} < 12`);
      }
      if (ch.missingCitations.length) {
        errors.push(`Chapter ${ch.chapter} has missing citations: [${ch.missingCitations.join(', ')}]`);
      }
    }
    if (errors.length) {
      console.error('STRICT BUILD FAILED:\n' + errors.map((e) => '  - ' + e).join('\n'));
      process.exit(1);
    }
  }

  const pages = paginateTo100(chapters);
  if (pages.length !== 100) {
    throw new Error(`Pagination invariant broken: expected 100 pages, got ${pages.length}`);
  }

  const masterBibliography = buildMasterBibliography(chapters);
  const indexEntries = buildIndex(chapters, pages);

  const enrichedTimeline = config.timeline.map((ev) => {
    const ch = chapters.find((c) => c.chapter === ev.chapter);
    return {
      ...ev,
      chapterTitle: ch ? ch.title : '',
      page: ch ? ch.startPage : 1
    };
  });

  const totalWords = chapters.reduce((s, c) => s + c.wordCount, 0);
  const totalTables = chapters.reduce((s, c) => s + c.tableCount, 0);
  const totalCallouts = chapters.reduce((s, c) => s + c.calloutCount, 0);

  const pageWords = pages.map((p) => p.wordCount);
  const minPageWords = Math.min(...pageWords);
  const maxPageWords = Math.max(...pageWords);
  const avgPageWords = Math.round(pageWords.reduce((a, b) => a + b, 0) / pages.length);

  const bookData = {
    meta: {
      id: config.id,
      slug: config.slug,
      theme: config.theme,
      title: config.title,
      subtitle: config.subtitle,
      editionNote: config.editionNote,
      companion: config.companion,
      parts: config.parts,
      builtAt: new Date().toISOString(),
      isComplete: missingFiles.length === 0 && !SAMPLE_TEST
    },
    stats: {
      totalWords,
      totalPages: pages.length,
      minPageWords,
      maxPageWords,
      avgPageWords,
      totalTables,
      totalCallouts,
      uniqueSources: masterBibliography.length,
      indexEntries: indexEntries.length
    },
    chapters: chapters.map((c) => ({
      chapter: c.chapter,
      title: c.title,
      subtitle: c.subtitle,
      era: c.era,
      part: c.part,
      keyFigures: c.keyFigures,
      keyTerms: c.keyTerms,
      isPlaceholder: c.isPlaceholder,
      wordCount: c.wordCount,
      readingMinutes: c.readingMinutes,
      tableCount: c.tableCount,
      calloutCount: c.calloutCount,
      sourcesCount: c.sourcesCount,
      missingCitations: c.missingCitations,
      startPage: c.startPage,
      endPage: c.endPage,
      pageCount: c.pageCount,
      sections: c.sections,
      sources: c.sources,
      fullHtml: c.blocks.map((b) => b.html).join('\n')
    })),
    pages,
    charts: config.charts,
    timeline: enrichedTimeline,
    bibliography: masterBibliography,
    index: indexEntries
  };

  if (SAMPLE_TEST) {
    console.log(`[SAMPLE TEST] ${config.title}`);
    console.log(`  Chapters: ${chapters.length}, Total Words: ${totalWords}, Pages: ${pages.length}`);
    console.log(`  Page word balance: min=${minPageWords}, avg=${avgPageWords}, max=${maxPageWords}`);
    console.log(`  Chapter page spans: ${bookData.chapters.map((c) => `Ch${c.chapter}:${c.startPage}-${c.endPage}(${c.pageCount}p)`).join(' | ')}`);
    console.log(`  Bib entries: ${masterBibliography.length}, Index entries: ${indexEntries.length}`);
    return;
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  const jsonStr = JSON.stringify(bookData);
  fs.writeFileSync(path.join(DATA_DIR, 'book.json'), jsonStr, 'utf8');
  fs.writeFileSync(path.join(DATA_DIR, 'book-bundle.js'), `window.__BOOK_DATA__ = ${jsonStr};\n`, 'utf8');
  fs.writeFileSync(path.join(__dirname, 'index.html'), renderIndexHtml(bookData), 'utf8');

  console.log(`[BUILD OK] ${config.title} (${missingFiles.length === 0 ? 'COMPLETE' : `DRAFT: ${12 - missingFiles.length}/12 real chapters`})`);
  console.log(`  Total Words: ${totalWords} | Pages: ${pages.length} (min=${minPageWords}, avg=${avgPageWords}, max=${maxPageWords})`);
  console.log(`  Unique Sources: ${masterBibliography.length} | Index Entries: ${indexEntries.length}`);
}

main();
