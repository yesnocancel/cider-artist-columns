// Artist Columns — macOS Music-style Artists view for Cider.
// Left pane: library artists. Right pane: the selected artist's albums, each with its track list.
// Shown in place of Cider's own library Artists page (sidebar "Artists" / Ctrl+4).
// Plain DOM, no build step. Edit and reload Cider (Ctrl+R) to apply changes.

const ID = 'yesnocancel.artist-columns';
const ARTISTS_PATH = '/am/library/artists';
const ARTISTS_CACHE = 'artistcols:artists'; // cached artist list, so the view opens instantly
const DEFAULTS = { enabled: true, sort: 'year', sortDir: 'asc', width: 260, selected: null };

const CSS = `
.ac-root{position:absolute;display:none;flex-direction:row;box-sizing:border-box;overflow:hidden;
  background:color-mix(in srgb,rgb(10,10,10),var(--keyColor,#fa2d48) 2%);color:var(--textDefault,#eee);
  font-size:13px;line-height:1.3;user-select:none}
body.body--light .ac-root{background:#f0f0f0;color:var(--textDefault,#111)}
.ac-root.ac-on{display:flex}
.ac-root.ac-fixed{position:fixed;inset:0;z-index:5000}
.ac-left{flex:0 0 auto;width:260px;min-width:160px;max-width:60%;display:flex;flex-direction:column;
  border-right:1px solid color-mix(in srgb,currentColor 14%,transparent)}
.ac-grip{flex:0 0 5px;margin-left:-3px;cursor:col-resize;z-index:1}
.ac-right{flex:1 1 0;min-width:0;display:flex;flex-direction:column}
.ac-bar{flex:0 0 auto;display:flex;align-items:center;gap:8px;padding:8px 12px}
.ac-bar input{flex:1;min-width:0;background:color-mix(in srgb,currentColor 9%,transparent);color:inherit;border:0;outline:0;
  border-radius:6px;padding:5px 9px;font:inherit}
.ac-bar input:focus{box-shadow:0 0 0 2px color-mix(in srgb,var(--keyColor,#fa2d48) 60%,transparent)}
.ac-title{font-size:20px;font-weight:700;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ac-sub{opacity:.6;font-size:12px;white-space:nowrap}
.ac-btn{background:color-mix(in srgb,currentColor 9%,transparent);color:inherit;border:0;border-radius:6px;padding:4px 10px;
  font:inherit;font-size:12px;cursor:pointer;white-space:nowrap}
.ac-btn:hover{background:color-mix(in srgb,currentColor 17%,transparent)}
.ac-btn.ac-key{background:var(--keyColor,#fa2d48);color:#fff}
.ac-scroll{flex:1 1 0;overflow-y:auto;overflow-x:hidden}
.ac-artist{display:flex;align-items:center;gap:9px;padding:5px 12px;cursor:default;margin:0 6px;border-radius:6px}
.ac-artist:hover{background:color-mix(in srgb,currentColor 7%,transparent)}
.ac-artist.ac-sel{background:var(--keyColor,#fa2d48);color:#fff}
.ac-avatar{flex:0 0 28px;height:28px;border-radius:50%;background:color-mix(in srgb,currentColor 14%,transparent) center/cover;
  display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:600;opacity:.9}
.ac-name{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ac-letter{padding:10px 18px 3px;font-size:11px;font-weight:700;opacity:.5}
.ac-album{display:flex;gap:22px;padding:18px 22px;border-top:1px solid color-mix(in srgb,currentColor 10%,transparent)}
.ac-album:first-child{border-top:0}
.ac-cover{flex:0 0 170px;width:170px}
.ac-cover img,.ac-cover .ac-noart{width:170px;height:170px;border-radius:7px;object-fit:cover;display:block;cursor:pointer;
  background:color-mix(in srgb,currentColor 10%,transparent);box-shadow:0 4px 14px rgba(0,0,0,.3)}
.ac-cover .ac-actions{display:flex;gap:6px;margin-top:10px}
.ac-cover .ac-actions .ac-btn{flex:1}
.ac-body{flex:1;min-width:0}
.ac-atitle{font-size:17px;font-weight:700;cursor:pointer;display:inline-block;max-width:100%}
.ac-atitle:hover{text-decoration:underline}
.ac-ameta{opacity:.6;font-size:12px;margin:2px 0 10px}
.ac-disc{font-size:11px;font-weight:700;opacity:.5;padding:8px 8px 3px}
.ac-track{display:flex;align-items:center;gap:10px;padding:5px 8px;border-radius:5px;cursor:default}
.ac-track:nth-child(odd){background:color-mix(in srgb,currentColor 4%,transparent)}
.ac-track:hover{background:color-mix(in srgb,currentColor 10%,transparent)}
.ac-track.ac-playing{color:var(--keyColor,#fa2d48);font-weight:600}
.ac-track.ac-na{opacity:.4}
.ac-num{flex:0 0 24px;text-align:right;opacity:.55;font-variant-numeric:tabular-nums;cursor:pointer}
.ac-track:hover .ac-num{opacity:1}
.ac-track:hover .ac-num span{display:none}
.ac-track:hover .ac-num::after{content:"▶";font-size:10px}
.ac-tname{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ac-tartist{opacity:.55;font-weight:400}
.ac-dur{flex:0 0 auto;opacity:.55;font-variant-numeric:tabular-nums}
.ac-back{position:absolute;display:none;z-index:1;box-shadow:0 2px 8px rgba(0,0,0,.35)}
.ac-back.ac-on{display:block}
.ac-msg{padding:30px;opacity:.6;text-align:center}
@container (max-width: 620px){.ac-album{flex-direction:column;gap:12px}}
@media (max-width: 900px){.ac-cover{flex-basis:110px;width:110px}.ac-cover img,.ac-cover .ac-noart{width:110px;height:110px}}
`;

// ---------- helpers ----------
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
const cacheGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } };
const cacheSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const app = () => window.CiderApp;

// Settings live in Cider's own config under plugins.<identifier>, like PluginKit's setupConfig does.
function settings() {
  try {
    const cfg = app().config.getRef();
    if (!cfg.plugins) cfg.plugins = {};
    if (!cfg.plugins[ID]) cfg.plugins[ID] = {};
    return cfg.plugins[ID];
  } catch { return (settings.fallback ??= {}); }
}
const getSetting = (k) => settings()[k] ?? DEFAULTS[k];
let saveTimer = null;
const setSetting = (k, v) => {
  if (settings()[k] === v) return;
  settings()[k] = v;
  clearTimeout(saveTimer); // Cider only writes its config file when asked to
  saveTimer = setTimeout(() => { try { app().config.saveConfig(); } catch {} }, 500);
};
const art = (a, size) => a?.url ? a.url.replace('{w}', size).replace('{h}', size).replace('{f}', 'jpg').replace('{c}', 'bb') : null;
const dur = (ms) => { if (!ms) return ''; const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const sortKey = (name) => (name || '').toLocaleLowerCase().replace(/^(the|a|an)\s+/, '');
const amStore = () => window.__PLUGINSYS__?.Stores?.appleMusicStore;
const log = (...a) => console.log('[artist-columns]', ...a);

// Cider's own Apple Music API helper: it adds the storefront, language and auth for us.
async function api(path, params) {
  const res = await app().v3(path, params);
  return res?.data ?? {};
}
async function apiAll(path, params, onPage) {
  let out = [], offset = 0;
  const limit = params?.limit ?? 100;
  for (;;) {
    const d = await api(path, { ...params, limit, offset });
    const items = d?.data ?? [];
    out = out.concat(items);
    onPage?.(out);
    if (!d?.next || items.length === 0) break;
    offset += items.length;
  }
  return out;
}

function podStore() {
  try { return app().PodRouter(); } catch { return undefined; }
}
function navigate(path) {
  app().pluginRouter.push(path);
}

// ---------- state ----------
const state = {
  artists: cacheGet(ARTISTS_CACHE, []),
  selected: getSetting('selected'),
  sort: getSetting('sort'),
  sortDir: getSetting('sortDir'),
  filter: '',
  albums: new Map(), // artistId -> [{album, tracks}]
  loadToken: 0,
  enabled: getSetting('enabled'),
  forced: false, // opened from menu when route detection isn't available
  loadedArtists: false,
};
const ui = {};

// ---------- UI ----------
function build() {
  const style = el('style'); style.textContent = CSS; document.head.appendChild(style);
  const root = ui.root = el('div', 'ac-root');
  root.dataset.plugin = ID;

  const left = ui.left = el('div', 'ac-left');
  left.style.width = getSetting('width') + 'px';
  const lbar = el('div', 'ac-bar');
  const filter = ui.filter = el('input'); filter.placeholder = 'Filter artists'; filter.type = 'search';
  filter.addEventListener('input', () => { state.filter = filter.value; renderArtists(); });
  filter.addEventListener('keydown', (e) => e.stopPropagation());
  lbar.appendChild(filter);
  ui.artistList = el('div', 'ac-scroll'); ui.artistList.tabIndex = 0;
  ui.artistList.addEventListener('keydown', onListKey);
  left.append(lbar, ui.artistList);

  const grip = el('div', 'ac-grip');
  grip.addEventListener('pointerdown', (e) => {
    e.preventDefault(); grip.setPointerCapture(e.pointerId);
    const x0 = e.clientX, w0 = left.offsetWidth;
    const move = (ev) => { left.style.width = Math.max(160, w0 + ev.clientX - x0) + 'px'; };
    const up = () => { grip.removeEventListener('pointermove', move); grip.removeEventListener('pointerup', up); setSetting('width', left.offsetWidth); };
    grip.addEventListener('pointermove', move); grip.addEventListener('pointerup', up);
  });

  const right = el('div', 'ac-right');
  right.style.containerType = 'inline-size';
  const rbar = el('div', 'ac-bar');
  ui.title = el('div', 'ac-title');
  ui.sub = el('div', 'ac-sub');
  ui.sortBtn = el('button', 'ac-btn');
  ui.sortBtn.addEventListener('click', () => {
    state.sort = state.sort === 'year' ? 'title' : 'year'; setSetting('sort', state.sort); renderAlbums();
  });
  const nativeBtn = el('button', 'ac-btn', 'Cider view');
  nativeBtn.title = 'Switch back to Cider\'s own Artists page (re-enable from the Plugins menu)';
  nativeBtn.addEventListener('click', () => setEnabled(false));
  ui.dirBtn = el('button', 'ac-btn');
  ui.dirBtn.addEventListener('click', () => {
    state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc'; setSetting('sortDir', state.sortDir); renderAlbums();
  });
  rbar.append(ui.title, ui.sub, ui.sortBtn, ui.dirBtn, nativeBtn);
  ui.albumList = el('div', 'ac-scroll');
  right.append(rbar, ui.albumList);

  root.append(left, grip, right);

  // shown on Cider's own Artists page while the column view is switched off
  ui.back = el('button', 'ac-btn ac-key ac-back', 'Column view');
  ui.back.addEventListener('click', () => setEnabled(true));
}

function visibleArtists() {
  const f = state.filter.trim().toLocaleLowerCase();
  return f ? state.artists.filter((a) => a.name.toLocaleLowerCase().includes(f)) : state.artists;
}

function renderArtists() {
  const list = ui.artistList; list.textContent = '';
  const items = visibleArtists();
  if (!items.length) { list.appendChild(el('div', 'ac-msg', state.loadedArtists ? 'No artists' : 'Loading artists…')); return; }
  const frag = document.createDocumentFragment();
  let letter = null;
  for (const a of items) {
    const k = sortKey(a.name)[0]?.toLocaleUpperCase() ?? '#';
    const L = /\p{L}/u.test(k) ? k : '#';
    if (L !== letter) { letter = L; frag.appendChild(el('div', 'ac-letter', L)); }
    const row = el('div', 'ac-artist' + (a.id === state.selected ? ' ac-sel' : ''));
    row.dataset.id = a.id;
    const av = el('div', 'ac-avatar', a.art ? '' : (a.name[0] || '?').toLocaleUpperCase());
    if (a.art) av.style.backgroundImage = `url("${a.art}")`;
    row.append(av, el('div', 'ac-name', a.name));
    frag.appendChild(row);
  }
  list.appendChild(frag);
  list.querySelector('.ac-sel')?.scrollIntoView({ block: 'nearest' });
}

function onArtistClick(e) {
  const row = e.target.closest('.ac-artist');
  if (row) selectArtist(row.dataset.id);
}
function onListKey(e) {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  e.preventDefault(); e.stopPropagation();
  const items = visibleArtists();
  let i = items.findIndex((a) => a.id === state.selected);
  i = Math.max(0, Math.min(items.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)));
  if (items[i]) selectArtist(items[i].id);
}

function selectArtist(id) {
  if (!id) return;
  state.selected = id; setSetting('selected', id);
  for (const r of ui.artistList.querySelectorAll('.ac-artist')) r.classList.toggle('ac-sel', r.dataset.id === id);
  ui.artistList.querySelector('.ac-sel')?.scrollIntoView({ block: 'nearest' });
  loadAlbums(id);
}

// The library changes while Cider runs (music added or removed), so the artist list is re-read
// whenever the view is shown, and at most every REFRESH_MS while it stays open.
const REFRESH_MS = 30000;
let artistsBusy = false, artistsAt = 0;
async function loadArtists() {
  if (artistsBusy) return;
  artistsBusy = true; artistsAt = Date.now();
  try {
    const raw = await apiAll('/v1/me/library/artists', { limit: 100, include: 'catalog' });
    if (!raw.length && state.artists.length) { state.loadedArtists = true; return; } // failed request: keep the cached list
    const artists = raw.map((a) => ({
      id: a.id,
      name: a.attributes?.name ?? 'Unknown Artist',
      art: art(a.relationships?.catalog?.data?.[0]?.attributes?.artwork, 80),
    })).sort((x, y) => sortKey(x.name).localeCompare(sortKey(y.name)));
    const changed = !state.loadedArtists || JSON.stringify(artists) !== JSON.stringify(state.artists);
    state.artists = artists;
    state.loadedArtists = true;
    if (changed) {
      cacheSet(ARTISTS_CACHE, state.artists);
      const top = ui.artistList.scrollTop;
      renderArtists();
      ui.artistList.scrollTop = top;
    }
    if (!state.artists.some((a) => a.id === state.selected)) selectArtist(state.artists[0]?.id);
  } catch (err) {
    console.error('[artist-columns] loading artists failed', err);
    state.loadedArtists = true;
    if (!state.artists.length) { ui.artistList.textContent = ''; ui.artistList.appendChild(el('div', 'ac-msg', 'Could not load artists: ' + (err?.message ?? err))); }
  } finally { artistsBusy = false; }
}

// Albums already seen are shown at once, then checked against the library again: an album added to
// (or removed from) a known artist, or one that gained tracks, replaces what is on screen.
const albumSig = (entries) => entries.map((e) => e.album.id + ':' + (e.album.attributes?.trackCount ?? '')).join(',');
async function loadAlbums(artistId) {
  const token = ++state.loadToken;
  const artist = state.artists.find((a) => a.id === artistId);
  ui.title.textContent = artist?.name ?? '';
  const cached = state.albums.get(artistId);
  if (cached) renderAlbums();
  else {
    ui.sub.textContent = '';
    ui.albumList.textContent = ''; ui.albumList.appendChild(el('div', 'ac-msg', 'Loading…'));
  }
  try {
    const albums = await apiAll(`/v1/me/library/artists/${encodeURIComponent(artistId)}/albums`, { limit: 100 });
    if (cached && !albums.length) return; // failed request: keep what we have
    const old = new Map((cached ?? []).map((e) => [e.album.id, e]));
    const entries = albums.map((album) => {
      const prev = old.get(album.id);
      const same = prev?.tracks && (prev.album.attributes?.trackCount ?? null) === (album.attributes?.trackCount ?? null);
      return { album, tracks: same ? prev.tracks : null };
    });
    if (cached && albumSig(cached) === albumSig(entries)) return;
    state.albums.set(artistId, entries);
    if (token === state.loadToken) {
      const top = ui.albumList.scrollTop;
      renderAlbums();
      if (cached) ui.albumList.scrollTop = top;
    }
    // fetch track lists, a few at a time
    const todo = entries.filter((e) => !e.tracks);
    let next = 0;
    const worker = async () => {
      while (next < todo.length) {
        const entry = todo[next++];
        try { entry.tracks = await apiAll(`/v1/me/library/albums/${encodeURIComponent(entry.album.id)}/tracks`, { limit: 100 }); }
        catch (err) { console.warn('[artist-columns] tracks failed', entry.album.id, err); entry.tracks = []; }
        if (state.selected === artistId) fillTracks(entry);
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
  } catch (err) {
    console.error('[artist-columns] loading albums failed', err);
    if (token === state.loadToken && !cached) { ui.albumList.textContent = ''; ui.albumList.appendChild(el('div', 'ac-msg', 'Could not load albums: ' + (err?.message ?? err))); }
  }
}

function refresh() {
  loadArtists();
  if (state.selected) loadAlbums(state.selected);
}

const year = (album) => (album.attributes?.releaseDate || '').slice(0, 4);

function renderAlbums() {
  const desc = state.sortDir === 'desc';
  ui.sortBtn.textContent = state.sort === 'year' ? 'Sort: Year' : 'Sort: Title';
  ui.sortBtn.title = 'Switch between sorting by year and by title';
  ui.dirBtn.textContent = desc ? '↓' : '↑';
  ui.dirBtn.title = state.sort === 'year'
    ? (desc ? 'Newest first' : 'Oldest first')
    : (desc ? 'Z to A' : 'A to Z');
  const entries = state.albums.get(state.selected);
  if (!entries) return;
  const byTitle = (a, b) => sortKey(a.album.attributes?.name).localeCompare(sortKey(b.album.attributes?.name));
  const dir = desc ? -1 : 1;
  const sorted = [...entries].sort((a, b) => {
    if (state.sort === 'title') return dir * byTitle(a, b);
    const ya = year(a.album), yb = year(b.album);
    if (!ya !== !yb) return ya ? -1 : 1; // albums without a year always go last
    return dir * ya.localeCompare(yb) || byTitle(a, b);
  });
  ui.sub.textContent = `${entries.length} album${entries.length === 1 ? '' : 's'}`;
  const list = ui.albumList; list.textContent = ''; list.scrollTop = 0;
  if (!sorted.length) { list.appendChild(el('div', 'ac-msg', 'No albums in your library for this artist')); return; }
  for (const entry of sorted) {
    const { album } = entry, at = album.attributes ?? {};
    const box = el('div', 'ac-album'); box.dataset.album = album.id;
    const cover = el('div', 'ac-cover');
    const src = art(at.artwork, 340);
    let img;
    if (src) { img = el('img'); img.loading = 'lazy'; img.src = src; img.alt = ''; } else img = el('div', 'ac-noart');
    img.dataset.act = 'open';
    const actions = el('div', 'ac-actions');
    const play = el('button', 'ac-btn ac-key', '▶ Play'); play.dataset.act = 'play';
    const shuf = el('button', 'ac-btn', 'Shuffle'); shuf.dataset.act = 'shuffle';
    actions.append(play, shuf);
    cover.append(img, actions);
    const body = el('div', 'ac-body');
    const title = el('div', 'ac-atitle', at.name ?? 'Unknown Album'); title.dataset.act = 'open';
    const meta = el('div', 'ac-ameta');
    entry.metaEl = meta; entry.tracksEl = el('div', 'ac-tracks');
    body.append(title, meta, entry.tracksEl);
    box.append(cover, body);
    list.appendChild(box);
    fillTracks(entry);
  }
}

function fillTracks(entry) {
  if (!entry.tracksEl?.isConnected) return;
  const { album, tracks } = entry, at = album.attributes ?? {};
  // Apple files a various-artists album under its first track's artist. Treat an album as a compilation
  // when its tracks are by at least three artists and none has more than half of them.
  let various = false;
  if (tracks?.length) {
    const counts = new Map();
    for (const t of tracks) { const k = (t.attributes?.artistName ?? '').toLocaleLowerCase(); counts.set(k, (counts.get(k) ?? 0) + 1); }
    various = counts.size >= 3 && Math.max(...counts.values()) <= tracks.length / 2;
  }
  const selName = state.artists.find((a) => a.id === state.selected)?.name;
  const bits = [];
  if (various) bits.push('Various Artists');
  else if (at.artistName && (tracks || at.artistName === selName)) bits.push(at.artistName); // unsure until the tracks are in
  if (year(album)) bits.push(year(album));
  const n = tracks ? tracks.length : at.trackCount;
  if (n) bits.push(`${n} song${n === 1 ? '' : 's'}`);
  if (tracks) { const total = tracks.reduce((s, t) => s + (t.attributes?.durationInMillis || 0), 0); if (total) bits.push(`${Math.round(total / 60000)} min`); }
  entry.metaEl.textContent = bits.join(' · ');
  const box = entry.tracksEl; box.textContent = '';
  if (!tracks) { box.appendChild(el('div', 'ac-sub', 'Loading tracks…')); return; }
  const discs = new Set(tracks.map((t) => t.attributes?.discNumber ?? 1));
  let disc = null;
  const nowId = nowPlayingIds();
  tracks.forEach((t, i) => {
    const ta = t.attributes ?? {};
    if (discs.size > 1 && (ta.discNumber ?? 1) !== disc) { disc = ta.discNumber ?? 1; box.appendChild(el('div', 'ac-disc', `DISC ${disc}`)); }
    const row = el('div', 'ac-track' + (ta.playParams ? '' : ' ac-na'));
    row.dataset.index = i; row.dataset.id = t.id; if (ta.playParams?.catalogId) row.dataset.cid = ta.playParams.catalogId;
    if (nowId.has(t.id) || (row.dataset.cid && nowId.has(row.dataset.cid))) row.classList.add('ac-playing');
    const num = el('div', 'ac-num'); num.dataset.act = 'track'; num.appendChild(el('span', null, ta.trackNumber ?? i + 1));
    const name = el('div', 'ac-tname', ta.name ?? '');
    if (ta.artistName && (various || (at.artistName && ta.artistName !== at.artistName))) name.appendChild(el('span', 'ac-tartist', '  —  ' + ta.artistName));
    row.append(num, name, el('div', 'ac-dur', dur(ta.durationInMillis)));
    box.appendChild(row);
  });
}

// ---------- playback ----------
function entryFor(node) {
  const id = node.closest('.ac-album')?.dataset.album;
  return state.albums.get(state.selected)?.find((e) => e.album.id === id);
}

async function playEntry(entry, index, shuffle) {
  if (!entry?.tracks?.length) return;
  const { album, tracks } = entry;
  try {
    const Logic = window.__PLUGINSYS__?.MK?.ListItemProviderLogic;
    if (!Logic) throw new Error('ListItemProviderLogic unavailable');
    const p = new Logic();
    p.fetchAttributes = false;
    p.playbackOriginType = album.type ?? 'library-albums';
    p.playbackOriginId = album.id;
    p.collectionName = album.attributes?.name;
    p.collectionArtwork = album.attributes?.artwork;
    p.resource = album;
    p.items = tracks;
    if (shuffle) await p.shufflePlay(); else await p.playAtIndex(index, tracks[index]?.id);
  } catch (err) {
    console.error('[artist-columns] play failed', err);
    window.__PLUGINSYS__?.Notifications?.notify?.({ title: 'Artist Columns', subtitle: 'Could not start playback: ' + (err?.message ?? err), type: 'warning' });
  }
}

// ---------- context menus ----------
// Cider doesn't expose its media-item menu builder to plugins, but its own list row component opens that
// menu on right-click. So we keep one hidden Cider row for the clicked item and forward the event to it.
let menuHost = null, menuMount = null;
function providerFor(entry) {
  const Logic = window.__PLUGINSYS__?.MK?.ListItemProviderLogic;
  if (!Logic) return undefined;
  const p = new Logic();
  p.fetchAttributes = false;
  p.playbackOriginType = entry.album.type ?? 'library-albums';
  p.playbackOriginId = entry.album.id;
  p.collectionName = entry.album.attributes?.name;
  p.collectionArtwork = entry.album.attributes?.artwork;
  p.resource = entry.album;
  p.items = entry.tracks ?? [];
  return p;
}
async function showNativeMenu(e, item, entry, index) {
  const App = window.__PLUGINSYS__?.App;
  if (!App?.RenderComponent || !item) return;
  e.preventDefault(); e.stopPropagation();
  try {
    menuMount?.unmount?.();
    menuHost?.remove();
    menuHost = el('div');
    menuHost.style.cssText = 'position:fixed;left:-10000px;top:0;width:600px;visibility:hidden;pointer-events:none';
    document.body.appendChild(menuHost);
    menuMount = App.RenderComponent({
      component: 'ListItem',
      props: { item, provider: providerFor(entry), index: String(index ?? 0), resource: entry.album, exclude: [] },
      element: menuHost,
    });
    await new Promise((r) => setTimeout(r, 0)); // let Cider's row mount and attach its listener
    const target = menuHost.firstElementChild;
    if (!target) throw new Error('Cider list row did not render');
    target.dispatchEvent(new MouseEvent('contextmenu', {
      bubbles: true, cancelable: true, view: window, button: 2, buttons: 2,
      clientX: e.clientX, clientY: e.clientY, screenX: e.screenX, screenY: e.screenY,
    }));
  } catch (err) {
    console.error('[artist-columns] context menu failed', err);
  }
}
function onAlbumPaneContextMenu(e) {
  const entry = entryFor(e.target);
  if (!entry) return;
  const row = e.target.closest('.ac-track');
  if (row) { const i = Number(row.dataset.index); showNativeMenu(e, entry.tracks?.[i], entry, i); }
  else if (e.target.closest('.ac-cover img, .ac-noart, .ac-atitle')) showNativeMenu(e, entry.album, entry, 0);
}

function onAlbumPaneClick(e) {
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (!act) return;
  const entry = entryFor(e.target);
  if (!entry) return;
  if (act === 'open') navigate(`/am/container/library-album/${entry.album.id}`);
  else if (act === 'play') playEntry(entry, 0, false);
  else if (act === 'shuffle') playEntry(entry, 0, true);
  else if (act === 'track') playEntry(entry, Number(e.target.closest('.ac-track').dataset.index), false);
}
function onAlbumPaneDblClick(e) {
  const row = e.target.closest('.ac-track');
  if (!row || e.target.closest('[data-act]')) return;
  playEntry(entryFor(row), Number(row.dataset.index), false);
}

function nowPlayingIds() {
  const item = amStore()?.nowPlayingItem;
  const ids = new Set();
  if (!item) return ids;
  const pp = item.attributes?.playParams;
  for (const v of [item.id, pp?.id, pp?.catalogId, pp?.reportingId]) if (v) ids.add(String(v));
  return ids;
}
function markPlaying() {
  if (!ui.root?.classList.contains('ac-on')) return;
  const ids = nowPlayingIds();
  for (const row of ui.albumList.querySelectorAll('.ac-track')) row.classList.toggle('ac-playing', ids.has(row.dataset.id) || (!!row.dataset.cid && ids.has(row.dataset.cid)));
}

// ---------- mounting / visibility ----------
function currentPath() {
  const p = podStore()?.currentPath;
  return typeof p === 'string' ? p.split('?')[0].replace(/\/$/, '') : null;
}

function place() {
  const root = ui.root;
  const bounds = document.querySelector('.new-shell-page-container .ns-cqbounds') ?? document.querySelector('.ns-cqbounds');
  const host = bounds?.parentElement ?? document.querySelector('.new-shell-page-container');
  if (!host) { // unknown layout: cover the window
    if (root.parentElement !== document.body) document.body.appendChild(root);
    root.classList.add('ac-fixed');
    return;
  }
  root.classList.remove('ac-fixed');
  if (bounds) {
    if (root.previousElementSibling !== bounds) bounds.after(root);
    root.style.left = bounds.offsetLeft + 'px'; root.style.top = bounds.offsetTop + 'px';
    root.style.width = bounds.offsetWidth + 'px'; root.style.height = bounds.offsetHeight + 'px';
  } else {
    if (root.parentElement !== host) host.appendChild(root);
    root.style.inset = '0';
  }
  // keep clear of Cider's floating top toolbar / bottom player, like its own pages do
  const page = bounds?.querySelector('.q-page');
  const cs = page ? getComputedStyle(page) : null;
  const top = cs ? parseFloat(cs.paddingTop) || 0 : 50;
  const bottom = cs ? parseFloat(cs.paddingBottom) || 0 : 0;
  root.style.paddingTop = top + 'px';
  ui.artistList.style.paddingBottom = ui.albumList.style.paddingBottom = Math.max(bottom, 12) + 'px';
}

function shouldShow() {
  if (state.forced) return true;
  return state.enabled && currentPath() === ARTISTS_PATH;
}

function placeBack() {
  const bounds = document.querySelector('.new-shell-page-container .ns-cqbounds') ?? document.querySelector('.ns-cqbounds');
  if (!bounds) { ui.back.classList.remove('ac-on'); return; }
  if (ui.back.parentElement !== bounds.parentElement) bounds.after(ui.back);
  const page = bounds.querySelector('.q-page');
  const top = page ? parseFloat(getComputedStyle(page).paddingTop) || 0 : 50;
  ui.back.style.top = bounds.offsetTop + top + 10 + 'px';
  ui.back.style.left = bounds.offsetLeft + bounds.offsetWidth - ui.back.offsetWidth - 24 + 'px';
}

function sync() {
  const showBack = !state.enabled && !state.forced && currentPath() === ARTISTS_PATH;
  if (showBack !== ui.back.classList.contains('ac-on')) ui.back.classList.toggle('ac-on', showBack);
  if (showBack) { placeBack(); trackNative(); }
  const on = shouldShow();
  const was = ui.root.classList.contains('ac-on');
  if (on) place();
  if (on && was && Date.now() - artistsAt > REFRESH_MS && !document.hidden) refresh();
  if (on === was) return;
  ui.root.classList.toggle('ac-on', on);
  if (on) {
    renderArtists();
    refresh();
    markPlaying();
  }
}

// ---------- keep the selected artist in step with Cider's own Artists page ----------
const nativeList = () => document.querySelector('.ns-cqbounds .artist-virtual-list');
const nativeName = (item) => item?.querySelector('.artist-name')?.textContent?.trim();
let nativeSel = null; // name last seen selected on Cider's page (its list is virtual, so remember it)
function trackNative() {
  const name = nativeName(document.querySelector('.ns-cqbounds .artist-item--selected'));
  if (name) nativeSel = name;
}
async function selectNative(name) {
  const list = nativeList();
  if (!list || !name) return;
  const find = () => [...list.querySelectorAll('.artist-item')].find((i) => nativeName(i) === name);
  const frame = () => new Promise((r) => setTimeout(r, 60));
  let item = find();
  if (!item) { // not rendered: jump to where it should be, then scan the whole list if needed
    const rowH = list.querySelector('.artist-item')?.offsetHeight || 56;
    const idx = state.artists.findIndex((a) => a.name === name);
    if (idx >= 0) { list.scrollTop = Math.max(0, idx * rowH - list.clientHeight / 2); await frame(); item = find(); }
    for (let top = 0; !item && top < list.scrollHeight; top += Math.max(100, list.clientHeight - rowH)) { list.scrollTop = top; await frame(); item = find(); }
  }
  if (!item) return;
  item.scrollIntoView({ block: 'nearest' });
  if (!item.classList.contains('artist-item--selected')) item.click();
  nativeSel = name;
}

function setEnabled(v) {
  if (v) { // coming from Cider's page: adopt its selection
    trackNative();
    const a = nativeSel && state.artists.find((x) => x.name === nativeSel);
    if (a && a.id !== state.selected) selectArtist(a.id);
  } else { // going to Cider's page: hand over ours
    selectNative(state.artists.find((x) => x.id === state.selected)?.name);
  }
  state.enabled = v; state.forced = false; setSetting('enabled', v); sync();
}

function openFromMenu() {
  state.enabled = true; setSetting('enabled', true);
  if (podStore()) { state.forced = false; navigate(ARTISTS_PATH); }
  else state.forced = !state.forced; // no route detection: plain toggle
  sync();
}

function setup() {
  build();
  ui.artistList.addEventListener('click', onArtistClick);
  ui.albumList.addEventListener('click', onAlbumPaneClick);
  ui.albumList.addEventListener('dblclick', onAlbumPaneDblClick);
  ui.albumList.addEventListener('contextmenu', onAlbumPaneContextMenu);
  renderArtists();

  const PS = window.__PLUGINSYS__;
  PS?.Components?.MainMenu?.addMenuItem?.({ label: 'Artist Columns: show Artists view', onClick: openFromMenu });
  PS?.Components?.MainMenu?.addMenuItem?.({ label: 'Artist Columns: use Cider\'s Artists page', onClick: () => setEnabled(false) });

  // Follow navigation. The tab store is reactive, but a light poll is the most robust across Cider updates.
  let subscribed = false, lastNow = null;
  setInterval(() => {
    if (!subscribed) { const s = podStore(); if (s?.$subscribe) { s.$subscribe(() => queueMicrotask(sync)); subscribed = true; } }
    sync();
    const np = amStore()?.nowPlayingItem?.id ?? null;
    if (np !== lastNow) { lastNow = np; markPlaying(); }
  }, 300);
  window.addEventListener('resize', () => ui.root.classList.contains('ac-on') && place());
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && state.forced) { state.forced = false; sync(); } });

  window.__artistColumns = { state, ui, sync, place, podStore, currentPath, menu: () => ({ menuHost, menuMount }) };
  log('ready');
}

export default {
  ce_prefix: 'artist-columns',
  identifier: ID,
  name: 'Artist Columns',
  description: 'macOS Music-style Artists view: artist list on the left, albums with their track lists on the right.',
  version: '1.0.1',
  author: 'Fabian Hartmann',
  repo: 'https://github.com/yesnocancel/cider-artist-columns',
  pluginKitVersion: '4',
  entry: { 'plugin.js': { type: 'main' } },
  setup() {
    try { setup(); } catch (err) { console.error('[artist-columns] setup failed', err); }
  },
};
