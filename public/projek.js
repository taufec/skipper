'use strict';
/* Projek layer: project view built from the task-context store (projek.json).
   Loaded before app.js; uses its helpers (h, icon, state, relTime, now) at call time. */

const PROJEK_STATUS = {
  perlu: { label: 'Perlu awak', short: 'Perlu awak', cls: 'waiting' },
  tersekat: { label: 'Tersekat', short: 'Tersekat', cls: 'permission' },
  jalan: { label: 'Jalan', short: 'Jalan', cls: 'working' },
  senyap: { label: 'Senyap', short: 'Senyap', cls: 'ended' },
};

// Soft gradient per project, stable from its name (personality without images).
const PROJEK_HUES = [[18, 42], [200, 230], [150, 180], [265, 300], [330, 10], [40, 70], [180, 210], [290, 320]];
function projekTone(name) {
  let x = 0;
  for (const c of name) x = (x * 31 + c.codePointAt(0)) >>> 0;
  const [a, b] = PROJEK_HUES[x % PROJEK_HUES.length];
  return `--p1:${a};--p2:${b}`;
}

function projekTile(p, size = '') {
  return h('span', { class: `p-tile ${size}`, style: projekTone(p.name), 'aria-hidden': 'true' }, p.emoji || '📁');
}

function projekPill(status) {
  const s = PROJEK_STATUS[status] || PROJEK_STATUS.jalan;
  return h('span', { class: `p-pill ${s.cls}` }, h('i', { class: `dot ${s.cls}` }), s.short);
}

function projekGreeting() {
  const hr = new Date(now()).getHours();
  return hr < 12 ? 'Selamat pagi' : hr < 15 ? 'Selamat tengah hari' : hr < 19 ? 'Selamat petang' : 'Selamat malam';
}

const projekById = (id) => state.projek?.projects.find((p) => p.id === id);

function answerChips(code) {
  if (!code) return null;
  const chip = (word, label) => h('button', {
    type: 'button', class: 'p-chip', title: `Salin "${code} ${word}"`,
    dataset: { action: 'copy', text: `${code} ${word}`, copied: `Disalin "${code} ${word}". Tampal dalam komen task TickTick.` },
  }, label);
  return h('div', { class: 'p-chips' }, chip('ya', '✓ Lulus'), chip('tak', '✕ Tak'), chip('tangguh', '↷ Tangguh'));
}

function approvalCard(a, p, inPage = false) {
  return h('article', { class: 'p-ask' },
    inPage ? null : h('a', { class: 'p-ask-proj', href: `#/p/${p.id}` }, projekTile(p, 'xs'), h('span', {}, p.name)),
    h('p', { class: 'p-ask-text' }, a.code ? h('b', { class: 'p-code' }, a.code) : null, a.text),
    h('div', { class: 'p-ask-foot' },
      answerChips(a.code),
      p.ticktick ? h('a', { class: 'p-link', href: p.ticktick, target: '_blank', rel: 'noopener' }, 'TickTick ↗') : null),
  );
}

function projekCard(p) {
  return h('a', { class: `p-card ${p.status}`, href: `#/p/${p.id}` },
    projekTile(p),
    h('div', { class: 'p-card-body' },
      h('div', { class: 'p-card-top' }, h('b', { class: 'p-card-name' }, p.name), p.approvals.length ? h('span', { class: 'p-count' }, p.approvals.length) : null),
      h('p', { class: 'p-card-why' }, p.why || p.siap || ''),
      h('span', { class: 'p-card-meta' }, relTime(p.lastAt), ` · ${p.sessionCount} sesi`, p.isNew ? ' · belum ada task' : ''),
    ),
  );
}

function renderProjekHome() {
  const d = state.projek;
  if (!d) return h('div', { class: 'empty' }, h('h1', {}, 'Memuatkan projek…'));
  const q = state.query.trim().toLowerCase();
  const projects = d.projects.filter((p) => !q || [p.name, p.why, p.goal, p.seterusnya].some((v) => v && v.toLowerCase().includes(q)));
  const asks = projects.flatMap((p) => p.approvals.map((a) => ({ a, p }))).sort((x, y) => y.a.at - x.a.at);
  const byStatus = (s) => projects.filter((p) => p.status === s);
  const changes = projects.flatMap((p) => p.changes.slice(0, 3).map((c) => ({ c, p })))
    .sort((x, y) => y.c.at - x.c.at).slice(0, 8);
  const perlu = byStatus('perlu').length;
  const lead = perlu
    ? `${perlu} projek tunggu awak. ${asks.length ? `${asks.length} kelulusan boleh dijawab terus.` : ''}`
    : 'Takde apa tunggu awak. Semua projek tengah jalan.';

  maybeStartTour();
  return h('div', { class: 'projek' },
    h('header', { class: 'p-hero' },
      h('button', { type: 'button', class: 'p-help', dataset: { tour: 'open' } }, '? Cara guna'),
      h('p', { class: 'p-eyebrow' }, new Date(now()).toLocaleDateString('ms-MY', { weekday: 'long', day: 'numeric', month: 'long' })),
      h('h1', {}, projekGreeting()),
      h('p', { class: 'p-lead' }, lead),
    ),
    d.focus.length ? h('section', { class: 'p-section' },
      h('h2', {}, 'Fokus hari ni'),
      h('ol', { class: 'p-focus' }, d.focus.map((f, i) => {
        const p = projekById(f.project);
        return h('li', {}, h('a', { href: `#/p/${f.project}`, style: p ? projekTone(p.name) : '' },
          h('span', { class: 'p-focus-n' }, i + 1),
          h('span', { class: 'p-focus-body' }, h('small', {}, p ? `${p.emoji} ${p.name}` : ''), h('b', {}, f.text))));
      })),
    ) : null,
    asks.length ? h('section', { class: 'p-section' },
      h('div', { class: 'section-head' }, h('h2', {}, 'Perlu awak jawab'), h('span', { class: 'meta' }, `${asks.length} kelulusan`)),
      h('div', { class: 'p-asks' }, asks.slice(0, 12).map(({ a, p }) => approvalCard(a, p))),
      asks.length > 12 ? h('p', { class: 'muted small' }, `+${asks.length - 12} lagi dalam halaman projek.`) : null,
    ) : null,
    h('section', { class: 'p-section' },
      h('h2', {}, 'Projek'),
      h('div', { class: 'p-board' }, ['perlu', 'tersekat', 'jalan', 'senyap'].map((s) => {
        const list = byStatus(s);
        if (!list.length) return null;
        return h('div', { class: `p-col ${s}` },
          h('div', { class: 'p-col-head' }, projekPill(s), h('span', { class: 'meta' }, list.length)),
          s === 'senyap'
            ? h('details', { class: 'p-quiet' }, h('summary', {}, `${list.length} projek takde gerak lebih ${d.quietDays} hari`), list.map(projekCard))
            : list.map(projekCard));
      })),
    ),
    changes.length ? h('section', { class: 'p-section' },
      h('h2', {}, 'Baru berubah'),
      h('ul', { class: 'p-feed' }, changes.map(({ c, p }) =>
        h('li', {}, h('a', { href: `#/p/${p.id}` }, projekTile(p, 'xs'),
          h('span', { class: 'p-feed-body' }, h('small', {}, p.name, ' · ', relTime(c.at)), h('span', {}, c.text)))))),
    ) : null,
    h('p', { class: 'p-foot muted small' }, 'Dikemas kini ', relTime(d.generatedAt), ' · baca sahaja, dari sistem sync'),
  );
}

function renderProjekPage(id) {
  const p = projekById(id);
  if (!state.projek) return h('div', { class: 'empty' }, h('h1', {}, 'Memuatkan projek…'));
  if (!p) return h('div', { class: 'empty' }, h('h1', {}, 'Projek tak jumpa'), h('p', {}, h('a', { href: '#/projek' }, 'Balik ke Hari ni')));
  const known = new Set(state.sessions.map((s) => s.id));
  const block = (title, ...body) => h('section', { class: 'p-block' }, h('h2', {}, title), ...body);
  const done = p.phases.filter((x) => x.done).length;

  return h('div', { class: 'projek p-page' },
    h('nav', { class: 'crumbs' }, h('a', { href: '#/projek' }, icon('back'), 'Hari ni')),
    h('header', { class: 'p-page-hero', style: projekTone(p.name) },
      projekTile(p, 'xl'),
      h('div', {},
        h('h1', {}, p.name),
        h('div', { class: 'p-page-status' }, projekPill(p.status), p.column ? h('span', { class: 'meta' }, p.column) : null),
        h('p', { class: 'p-why' }, p.why),
      ),
    ),
    h('div', { class: 'p-grid' },
      h('div', {},
        p.goal ? block('Nak pi mana', h('p', { class: 'p-big' }, p.goal)) : null,
        (p.approvals.length || (p.tunggu && p.status === 'perlu')) ? block(`Tunggu awak${p.approvals.length ? ` · ${p.approvals.length}` : ''}`,
          p.approvals.length
            ? h('div', { class: 'p-asks stack' }, p.approvals.slice(0, 5).map((a) => approvalCard(a, p, true)),
              p.approvals.length > 5 ? h('details', { class: 'p-more' }, h('summary', {}, `${p.approvals.length - 5} lagi`),
                h('div', { class: 'p-asks stack' }, p.approvals.slice(5).map((a) => approvalCard(a, p, true)))) : null)
            : h('p', {}, p.tunggu)) : null,
        p.waiting.length || (p.tunggu && p.status === 'tersekat') ? block('Tunggu orang lain',
          p.waiting.length ? h('ul', { class: 'p-list' }, p.waiting.map((w) => h('li', {}, w.text))) : h('p', {}, p.tunggu)) : null,
        p.seterusnya ? block('Seterusnya', h('p', { class: 'p-next' }, '➡️ ', p.seterusnya)) : null,
        p.siap ? block('Dah siap', h('p', {}, '✅ ', p.siap)) : null,
        p.phases.length ? block(`Fasa · ${done}/${p.phases.length}`,
          h('div', { class: 'progress' }, h('div', { class: 'bar' }, h('i', { style: `width:${Math.round((done / p.phases.length) * 100)}%` }))),
          h('ul', { class: 'p-list phases' }, p.phases.map((x) => h('li', { class: x.done ? 'done' : '' }, x.done ? '✓ ' : '○ ', x.title)))) : null,
      ),
      h('div', {},
        p.changes.length ? block('Perubahan terakhir',
          h('ul', { class: 'p-feed compact' }, p.changes.slice(0, 3).map((c) => h('li', {}, h('span', { class: 'p-feed-body' }, h('small', {}, relTime(c.at)), h('span', {}, c.text))))),
          p.changes.length > 3 ? h('details', { class: 'p-more' }, h('summary', {}, `${p.changes.length - 3} lagi`),
            h('ul', { class: 'p-feed compact' }, p.changes.slice(3).map((c) => h('li', {}, h('span', { class: 'p-feed-body' }, h('small', {}, relTime(c.at)), h('span', {}, c.text)))))) : null) : null,
        block(`Dari mana · ${p.sessionCount} sesi`,
          h('ul', { class: 'p-sessions' }, p.sessions.map((s) => h('li', {},
            known.has(s.id)
              ? h('a', { href: `#/s/${s.id}` }, h('span', {}, s.title || s.id.slice(0, 8)), relTime(s.at))
              : s.url ? h('a', { href: s.url, target: '_blank', rel: 'noopener' }, h('span', {}, s.title || s.id.slice(0, 8)), relTime(s.at))
                : h('span', {}, h('span', {}, s.title || s.id.slice(0, 8)), relTime(s.at)))))),
        p.suggested.length ? h('details', { class: 'p-block p-more' }, h('summary', {}, `Cadangan subtask · ${p.suggested.length}`),
          h('ul', { class: 'p-list' }, p.suggested.map((x) => h('li', {}, x)))) : null,
        p.ticktick ? h('a', { class: 'btn', href: p.ticktick, target: '_blank', rel: 'noopener' }, 'Buka dalam TickTick ↗') : null,
      ),
    ),
  );
}

async function loadProjek() {
  try {
    state.projek = await getJson('/api/projek');
  } catch {
    state.projek = state.projek || null;
  }
}

/* ---------- first-run walkthrough ---------- */

const TOUR = [
  {
    art: '👋', title: 'Ni papan projek awak',
    body: 'Setiap minit, sistem baca semua sesi AI awak (Claude A & B, Codex, Hermes) dan isi status setiap projek sendiri. Tak payah minta recap lagi.',
  },
  {
    art: '🎯', title: 'Mula dengan Fokus',
    body: 'Paling atas ada maksimum 3 benda paling penting hari ni. Ketik mana-mana satu untuk buka projek tu.',
    demo: () => h('div', { class: 'tour-demo focus' }, h('span', { class: 'p-focus-n' }, '1'), h('b', {}, 'Langkah seterusnya projek paling aktif')),
  },
  {
    art: '🙋', title: 'Jawab kelulusan',
    body: 'Bila AI perlukan keputusan awak, dia keluar sebagai kad dengan kod K. Ketik Lulus, Tak atau Tangguh untuk salin jawapan (contoh "K4 ya"), lepas tu tampal dalam komen task TickTick. Sistem tutup sendiri.',
    demo: () => h('div', { class: 'tour-demo' }, h('p', {}, h('b', { class: 'p-code' }, 'K4'), 'Sahkan nombor akaun dalam poster?'),
      h('div', { class: 'p-chips' }, h('span', { class: 'p-chip' }, '✓ Lulus'), h('span', { class: 'p-chip' }, '✕ Tak'), h('span', { class: 'p-chip' }, '↷ Tangguh'))),
  },
  {
    art: '🚦', title: 'Status sekali imbas',
    body: 'Setiap projek ada satu status, dan sebab dia ditulis bawah nama projek.',
    demo: () => h('ul', { class: 'tour-legend' },
      h('li', {}, projekPill('perlu'), 'Ada benda tunggu awak'),
      h('li', {}, projekPill('tersekat'), 'Tunggu orang lain'),
      h('li', {}, projekPill('jalan'), 'Bergerak, takde masalah'),
      h('li', {}, projekPill('senyap'), 'Takde gerak lebih 7 hari')),
  },
  {
    art: '📱', title: 'Jadikan macam app',
    body: 'Di iPhone: buka dalam Safari, ketik Kongsi, pilih "Tambah ke Skrin Utama". Papan ni baca sahaja, jadi dia takkan ubah apa-apa dalam projek awak.',
  },
];

function tourOpen() {
  return state.projekTour != null;
}

function renderTour() {
  if (!tourOpen()) return null;
  const i = state.projekTour;
  const step = TOUR[i];
  const last = i === TOUR.length - 1;
  return h('div', { class: 'tour', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'tour-title' },
    h('div', { class: 'tour-card' },
      h('button', { type: 'button', class: 'tour-skip', dataset: { tour: 'done' } }, last ? '' : 'Langkau'),
      h('div', { class: 'tour-art', style: projekTone(step.title) }, step.art),
      h('h2', { id: 'tour-title' }, step.title),
      h('p', {}, step.body),
      step.demo ? step.demo() : null,
      h('div', { class: 'tour-foot' },
        h('div', { class: 'tour-dots', 'aria-label': `Langkah ${i + 1} daripada ${TOUR.length}` },
          TOUR.map((_, j) => h('i', { class: j === i ? 'on' : '' }))),
        h('div', { class: 'tour-btns' },
          i > 0 ? h('button', { type: 'button', class: 'btn', dataset: { tour: 'back' } }, 'Balik') : null,
          h('button', { type: 'button', class: 'btn primary', dataset: { tour: last ? 'done' : 'next' } }, last ? 'Mula guna' : 'Seterusnya')),
      ),
    ),
  );
}

function setTour(value) {
  state.projekTour = value;
  if (value == null) store.set('projek.tour', 'done');
  const old = document.querySelector('.tour');
  const next = renderTour();
  if (old && next) old.replaceWith(next);
  else if (old) old.remove();
  else if (next) document.body.append(next);
  document.querySelector('.tour .btn.primary')?.focus();
}

document.addEventListener('click', (event) => {
  const el = event.target.closest('[data-tour]');
  if (!el) return;
  const a = el.dataset.tour;
  if (a === 'open') setTour(0);
  else if (a === 'next') setTour(Math.min(state.projekTour + 1, TOUR.length - 1));
  else if (a === 'back') setTour(Math.max(state.projekTour - 1, 0));
  else if (a === 'done') setTour(null);
});
document.addEventListener('keydown', (event) => {
  if (!tourOpen()) return;
  if (event.key === 'Escape') { event.stopImmediatePropagation(); setTour(null); }
  else if (event.key === 'ArrowRight') setTour(Math.min(state.projekTour + 1, TOUR.length - 1));
  else if (event.key === 'ArrowLeft') setTour(Math.max(state.projekTour - 1, 0));
}, true);

// First visit to the Projek tab: start the walkthrough once.
function maybeStartTour() {
  if (state.projekTour == null && !state.projekTourShown && store.get('projek.tour') !== 'done' && !new URLSearchParams(location.search).has('static')) {
    state.projekTourShown = true;
    setTimeout(() => setTour(0), 300);
  }
}
