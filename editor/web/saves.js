// Saves: an Are.na-style board for saves.shaurya.site.
//
// Groups (with a name and description) hold blocks: links, notes and images.
// A block can sit in several groups at once. Everything saves as you go into
// the saves-data folder; "Publish saves" sends it to GitHub, where the saves
// site reads it from. Uses the helpers in app.js (el, api, dialog, …).
'use strict';

const saves = {
  loaded: false,
  missing: null, // folder path when saves-data can't be found
  groups: [],
  blocks: [],
  open: null, // null = all groups, a group id, ALL or LOOSE
  filter: '',
  dirty: false,
  unpublished: 0,
  liveUrl: 'https://saves.shaurya.site',
};

const ALL = '@all';
const LOOSE = '@unsorted';

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const groupById = (id) => saves.groups.find((g) => g.id === id);
const knownGroups = (b) => b.categories.filter((id) => groupById(id));
const blocksIn = (id) =>
  id === ALL ? saves.blocks
    : id === LOOSE ? saves.blocks.filter((b) => !knownGroups(b).length)
      : saves.blocks.filter((b) => b.categories.includes(id));
const kindOf = (b) => (b.image ? 'image' : b.url ? 'link' : b.text ? 'text' : 'link');
const KIND_LABEL = { link: 'Link', text: 'Text', image: 'Image' };
const imageSrc = (b) => `/saves-data/${b.image.split('/').map(encodeURIComponent).join('/')}`;
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

function blockName(b) {
  if (b.title) return b.title;
  if (b.text) return b.text.split('\n')[0].slice(0, 60);
  if (b.url) return hostOf(b.url);
  return 'Untitled';
}

function slug(text) {
  return String(text).normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/['’"]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'group';
}

function uniqueGroupId(name) {
  const base = slug(name);
  let id = base;
  for (let n = 2; groupById(id); n++) id = `${base}-${n}`;
  return id;
}

// Something typed or pasted: a web address becomes a link, anything else a note.
function asUrl(text) {
  const t = text.trim();
  if (/\s/.test(t)) return null;
  if (/^https?:\/\/\S+$/i.test(t)) return t;
  if (/^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(t)) return `https://${t}`;
  return null;
}

// ---- loading & saving ----------------------------------------------------

async function loadSaves({ sync = false } = {}) {
  const data = await api('GET', `/api/saves${sync ? '?sync=1' : ''}`);
  if (data.missing) {
    saves.missing = data.folder;
    saves.loaded = true;
    return data;
  }
  saves.missing = null;
  saves.groups = data.groups;
  saves.blocks = data.blocks.map((b) => ({ ...b, categories: Array.isArray(b.categories) ? b.categories : [] }));
  saves.unpublished = data.unpublished;
  saves.liveUrl = data.liveUrl || saves.liveUrl;
  saves.loaded = true;
  return data;
}

async function openSaves(open = saves.open) {
  await flushSave();
  state.page = null;
  if (!saves.loaded || !saves.dirty) {
    const data = await attempt(() => loadSaves({ sync: true }));
    if (!data) return;
    if (data.synced) setSaveState('Up to date');
  }
  if (open && open !== ALL && open !== LOOSE && !groupById(open)) open = null;
  saves.open = open;
  saves.filter = '';
  showView('saves');
  memorize('last', '@saves');
  memorize('savesOpen', open);
  renderSaves();
}

let savesTimer;
function markSavesDirty() {
  saves.dirty = true;
  setSaveState('Saving…');
  clearTimeout(savesTimer);
  savesTimer = setTimeout(flushSaves, 500);
}

async function flushSaves() {
  clearTimeout(savesTimer);
  if (!saves.dirty) return;
  saves.dirty = false;
  try {
    const res = await api('PUT', '/api/saves', { groups: saves.groups, blocks: saves.blocks });
    saves.unpublished = res.unpublished;
    if (state.view === 'saves') setSaveState('Saved');
    renderSidebar();
    reloadSavesPreview();
  } catch (err) {
    saves.dirty = true;
    setSaveState('NOT SAVED');
    toast(`Couldn't save: ${err.message}`);
  }
}

async function refreshSavesBadge() {
  const data = await api('GET', '/api/saves').catch(() => null);
  if (!data || data.missing) return;
  saves.unpublished = data.unpublished;
  if (state.view === 'saves' && !saves.dirty && !openDialogs.size) {
    const changed = JSON.stringify(data.groups) !== JSON.stringify(saves.groups) || JSON.stringify(data.blocks) !== JSON.stringify(saves.blocks);
    if (changed) {
      await loadSaves();
      renderSaves();
    }
  }
  renderSidebar();
}

// ---- preview -------------------------------------------------------------

function savesPreviewSrc() {
  const hash = saves.open && saves.open !== ALL && saves.open !== LOOSE ? `#${encodeURIComponent(saves.open)}` : '';
  return `/saves-site/${hash}`;
}

function showSavesPreview() {
  const frame = $('preview');
  const src = savesPreviewSrc();
  $('preview-url').textContent = `saves.shaurya.site/${src.slice('/saves-site/'.length)}`;
  const wasSaves = (frame.dataset.target || '').startsWith('/saves-site/');
  frame.dataset.target = src;
  if (wasSaves && frame.contentWindow) {
    try {
      frame.contentWindow.location.hash = src.split('#')[1] || '';
      return;
    } catch {}
  }
  frame.src = src;
}

let savesPreviewTimer;
function reloadSavesPreview() {
  if (state.view !== 'saves') return;
  clearTimeout(savesPreviewTimer);
  savesPreviewTimer = setTimeout(() => {
    try {
      $('preview').contentWindow.location.reload();
    } catch {
      $('preview').src = savesPreviewSrc();
    }
  }, 300);
}

// ---- adding blocks -------------------------------------------------------

function newBlockGroups() {
  return saves.open && saves.open !== ALL && saves.open !== LOOSE ? [saves.open] : [];
}

function addLink(url) {
  const block = { title: hostOf(url), url, categories: newBlockGroups(), added: today() };
  saves.blocks.push(block);
  markSavesDirty();
  renderSaves({ scrollTo: block });
  const placeholder = block.title;
  api('GET', `/api/saves/title?url=${encodeURIComponent(url)}`)
    .then(({ title }) => {
      if (!title || block.title !== placeholder || !saves.blocks.includes(block)) return;
      block.title = title;
      markSavesDirty();
      // Swap just that tile, so whatever's being typed elsewhere stays put.
      const tile = [...document.querySelectorAll('#view-saves .blk')].find((t) => t._block === block);
      tile?.replaceWith(blockTile(block));
    })
    .catch(() => {});
}

function addText(text) {
  const block = { title: '', text, categories: newBlockGroups(), added: today() };
  saves.blocks.push(block);
  markSavesDirty();
  renderSaves({ scrollTo: block });
}

// Several addresses pasted at once (one per line) become several links.
function addFromText(raw) {
  const text = raw.trim();
  if (!text) return false;
  const lines = text.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  const urls = lines.map(asUrl);
  if (urls.every(Boolean)) urls.forEach(addLink);
  else addText(text);
  return true;
}

async function addImages(files) {
  const images = files.filter(isImageFile);
  if (!images.length) return;
  for (const [i, file] of images.entries()) {
    setSaveState(`Adding ${i + 1} of ${images.length}…`);
    const stamp = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
    const pasted = !file.name || file.name === 'image.png';
    const name = pasted ? `pasted-${stamp}${i || ''}.${(file.type.split('/')[1] || 'png').replace('jpeg', 'jpg')}` : file.name;
    try {
      const res = await fetch(`/api/saves/image?name=${encodeURIComponent(name)}`, { method: 'POST', headers: { 'X-Portfolio': '1' }, body: file });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Upload failed (${res.status})`);
      const title = pasted ? '' : name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
      const block = { title, image: data.image, categories: newBlockGroups(), added: today() };
      saves.blocks.push(block);
      markSavesDirty();
      renderSaves({ scrollTo: block });
    } catch (err) {
      await alertBox(err.message);
    }
  }
}

function pickSaveImages() {
  const input = el('input', { type: 'file', accept: 'image/*,.heic,.heif', multiple: true });
  input.onchange = () => addImages([...input.files]);
  input.click();
}

// ---- groups --------------------------------------------------------------

function groupForm(group = {}) {
  const name = el('input', { type: 'text', value: group.name || '', placeholder: 'e.g. Type foundries' });
  const description = el('textarea', { rows: 3, value: group.description || '', placeholder: 'What this group collects (optional)' });
  return {
    name,
    description,
    body: el('div', {},
      el('div', { class: 'field' }, el('label', {}, 'Name'), name),
      el('div', { class: 'field' }, el('label', {}, 'Description'), description)),
  };
}

async function newGroup() {
  const form = groupForm();
  const made = await dialog({
    title: 'New group',
    body: form.body,
    buttons: [
      { label: 'Cancel', value: undefined },
      {
        label: 'Make group',
        primary: true,
        run: (close) => {
          const name = form.name.value.trim();
          if (!name) return form.name.focus();
          close({ id: uniqueGroupId(name), name, description: form.description.value.trim() });
        },
      },
    ],
  });
  if (!made) return;
  saves.groups.push(made);
  markSavesDirty();
  openSaves(made.id);
}

async function deleteGroup(group) {
  const inside = blocksIn(group.id);
  const onlyHere = inside.filter((b) => knownGroups(b).length === 1);
  const also = el('input', { type: 'checkbox', id: 'del-blocks' });
  const body = el('div', {},
    el('p', {}, `Delete the group “${group.name}”?`),
    inside.length
      ? el('p', {}, `${plural(inside.length, 'block')} in it. ${onlyHere.length
        ? `${plural(onlyHere.length, 'block')} ${onlyHere.length === 1 ? 'isn’t' : 'aren’t'} in any other group and will move to Unsorted.`
        : 'They’re all in other groups too, so they stay there.'}`)
      : el('p', {}, 'It’s empty.'),
    onlyHere.length ? el('div', { class: 'check-line' }, also, el('label', { htmlFor: 'del-blocks' }, `Delete those ${plural(onlyHere.length, 'block')} too`)) : null);
  const yes = await dialog({ title: 'Delete group', body, buttons: [{ label: 'Cancel', value: false }, { label: 'Delete group', primary: true, value: true }] });
  if (!yes) return;
  if (also.checked) saves.blocks = saves.blocks.filter((b) => !onlyHere.includes(b));
  for (const b of saves.blocks) b.categories = b.categories.filter((id) => id !== group.id);
  saves.groups = saves.groups.filter((g) => g !== group);
  markSavesDirty();
  openSaves(null);
}

function moveGroup(from, to) {
  if (from === to || to < 0 || to >= saves.groups.length) return;
  saves.groups.splice(to, 0, saves.groups.splice(from, 1)[0]);
  markSavesDirty();
  renderSaves();
}

// ---- a block, up close ----------------------------------------------------

async function openBlock(block) {
  const kind = kindOf(block);
  const title = el('input', { type: 'text', value: block.title || '', placeholder: kind === 'link' ? hostOf(block.url || '') : 'Optional' });
  const url = el('input', { type: 'text', value: block.url || '', placeholder: kind === 'image' ? 'Where it’s from (optional)' : 'https://…' });
  const text = el('textarea', { rows: 8, value: block.text || '', class: 'blk-text-input' });
  const note = el('textarea', { rows: 3, value: block.note || '', placeholder: 'Why you saved it (optional, shows under it)' });

  const picked = new Set(block.categories);
  const missing = block.categories.filter((id) => !groupById(id));
  const groupRow = (id, label, extra) => {
    const box = el('input', { type: 'checkbox', id: `g-${id}`, checked: picked.has(id), onchange: () => (box.checked ? picked.add(id) : picked.delete(id)) });
    return el('div', { class: 'check-line' }, box, el('label', { htmlFor: `g-${id}` }, label), extra ? el('span', { class: 'hint' }, extra) : null);
  };
  const groupsBox = el('div', { class: 'connect-list' },
    saves.groups.map((g) => groupRow(g.id, g.name)),
    missing.map((id) => groupRow(id, id, 'no such group')));

  const preview = kind === 'image'
    ? el('div', { class: 'blk-big' }, el('img', { src: imageSrc(block), alt: '' }))
    : kind === 'text'
      ? null
      : el('div', { class: 'blk-big link' },
        el('div', { class: 'blk-big-title' }, blockName(block)),
        el('div', { class: 'url' }, block.url));

  const fields = el('div', { class: 'blk-fields' },
    el('div', { class: 'field' }, el('label', {}, 'Title'), title),
    kind === 'text'
      ? el('div', { class: 'field' }, el('label', {}, 'Text'), text)
      : el('div', { class: 'field' }, el('label', {}, kind === 'image' ? 'Source link' : 'Address'), url),
    kind === 'text' ? null : el('div', { class: 'field' }, el('label', {}, 'Note'), note),
    el('div', { class: 'subhead' }, 'In these groups'),
    groupsBox,
    block.added ? el('div', { class: 'hint' }, `Added ${block.added}`) : null);

  const result = await dialog({
    title: KIND_LABEL[kind],
    wide: true,
    body: el('div', { class: `blk-detail${preview ? '' : ' solo'}` }, preview, fields),
    buttons: [
      { label: 'Delete block…', left: true, value: 'delete' },
      block.url ? { label: 'Open link', run: () => openExternal(block.url) } : null,
      { label: 'Cancel', value: undefined },
      { label: 'Done', primary: true, value: 'save' },
    ].filter(Boolean),
  });

  if (result === 'delete') {
    const sure = await confirmBox('Delete block', `Delete “${blockName(block)}” from every group?`, 'Delete');
    if (!sure) return openBlock(block);
    saves.blocks = saves.blocks.filter((b) => b !== block);
    markSavesDirty();
    renderSaves();
    return undefined;
  }
  if (result !== 'save') return undefined;

  if (kind === 'text' && !text.value.trim()) {
    await alertBox('A text block needs some text. Use Delete block to remove it.');
    return openBlock(block);
  }
  if (kind === 'link') {
    const fixed = asUrl(url.value) || url.value.trim();
    if (!fixed) {
      await alertBox('A link block needs an address. Use Delete block to remove it.');
      return openBlock(block);
    }
    block.url = fixed;
  }
  if (kind === 'image') block.url = url.value.trim();
  block.title = title.value.trim();
  if (kind === 'text') block.text = text.value.trim();
  else block.note = note.value.trim();
  // Keep the order groups are listed in.
  block.categories = [...saves.groups.map((g) => g.id), ...missing].filter((id) => picked.has(id));
  markSavesDirty();
  renderSaves();
  return undefined;
}

// ---- drawing -------------------------------------------------------------

function blockTile(block) {
  const kind = kindOf(block);
  const others = knownGroups(block).filter((id) => id !== saves.open).length;
  let face;
  if (kind === 'image') {
    face = el('div', { class: 'blk-face image' }, el('img', { src: imageSrc(block), alt: '', loading: 'lazy', decoding: 'async', draggable: false }));
  } else if (kind === 'text') {
    face = el('div', { class: 'blk-face text' }, el('div', {}, block.text));
  } else {
    face = el('div', { class: 'blk-face link' },
      el('div', { class: 'blk-link-title' }, blockName(block)),
      block.note ? el('div', { class: 'blk-link-note' }, block.note) : null,
      el('div', { class: 'blk-link-host' }, hostOf(block.url || '')));
  }
  const tile = el('button', { class: 'blk', title: block.url || blockName(block), onclick: () => openBlock(block) },
    face,
    el('div', { class: 'blk-cap' },
      el('span', { class: 'blk-name' }, kind === 'text' && !block.title ? '' : blockName(block)),
      el('span', { class: 'blk-meta' }, KIND_LABEL[kind], others ? ` · +${others}` : '')));
  tile._block = block;
  return tile;
}

function addTile() {
  const input = el('textarea', {
    rows: 4,
    placeholder: 'Paste a link or write something…',
    onkeydown: (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        go();
      }
    },
  });
  const go = () => {
    if (addFromText(input.value)) input.value = '';
    else input.focus();
  };
  return el('div', { class: 'blk add' },
    el('div', { class: 'blk-face add-face' },
      el('div', { class: 'add-label' }, 'Add a block'),
      input,
      el('div', { class: 'add-row' },
        el('button', { class: 'heavy', onclick: go }, 'Add'),
        el('button', { onclick: pickSaveImages }, 'Image…'))),
    el('div', { class: 'blk-cap' }, el('span', { class: 'blk-meta' }, 'or drop / paste images and links')));
}

let groupDragFrom = null;

function groupCard(group, i) {
  const inside = blocksIn(group.id);
  const stack = inside.slice(-3).reverse();
  const card = el('div', { class: 'ch-card', draggable: true, tabIndex: 0, onclick: () => openSaves(group.id), onkeydown: (e) => e.key === 'Enter' && openSaves(group.id) },
    el('div', { class: 'ch-name' }, group.name),
    group.description ? el('div', { class: 'ch-desc' }, group.description) : el('div', { class: 'ch-desc none' }, 'No description'),
    el('div', { class: 'ch-stack' }, stack.map((b) => el('div', {}, kindOf(b) === 'image' ? `▣ ${blockName(b)}` : blockName(b)))),
    el('div', { class: 'ch-foot' }, el('span', {}, plural(inside.length, 'block')), el('span', { class: 'ch-id' }, `#${group.id}`)));
  card.addEventListener('dragstart', (e) => {
    groupDragFrom = i;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', group.name);
    setTimeout(() => card.classList.add('dragging'), 0);
  });
  card.addEventListener('dragover', (e) => {
    if (groupDragFrom === null) return;
    e.preventDefault();
    card.classList.add('drop-target');
  });
  card.addEventListener('dragleave', () => card.classList.remove('drop-target'));
  card.addEventListener('drop', (e) => {
    if (groupDragFrom === null) return;
    e.preventDefault();
    e.stopPropagation();
    const from = groupDragFrom;
    groupDragFrom = null;
    moveGroup(from, i);
  });
  card.addEventListener('dragend', () => {
    groupDragFrom = null;
    document.querySelectorAll('.ch-card.dragging, .ch-card.drop-target').forEach((c) => c.classList.remove('dragging', 'drop-target'));
  });
  return card;
}

function specialCard(id, name, desc) {
  const n = blocksIn(id).length;
  return el('div', { class: 'ch-card special', tabIndex: 0, onclick: () => openSaves(id), onkeydown: (e) => e.key === 'Enter' && openSaves(id) },
    el('div', { class: 'ch-name' }, name),
    el('div', { class: 'ch-desc' }, desc),
    el('div', { class: 'ch-foot' }, el('span', {}, plural(n, 'block'))));
}

function matches(block, q) {
  if (!q) return true;
  return [block.title, block.url, block.text, block.note].some((v) => v && v.toLowerCase().includes(q));
}

function renderSaves({ scrollTo } = {}) {
  const box = $('view-saves');
  if (state.view !== 'saves') return;
  showSavesPreview();

  if (saves.missing) {
    $('crumb').textContent = 'Saves';
    box.replaceChildren(el('div', { class: 'sheet' },
      el('h1', {}, 'Saves'),
      el('p', {}, `Couldn’t find the saves-data folder. It should be at ${saves.missing}.`),
      el('p', {}, 'Ask Claude Code to clone wtrm3ln/saves-data there, then reopen this.')));
    return;
  }

  const open = saves.open;
  const group = groupById(open);
  const looseCount = blocksIn(LOOSE).length;

  if (!open) {
    $('crumb').textContent = 'Saves';
    box.replaceChildren(
      el('div', { class: 'saves-bar' },
        el('b', {}, 'All groups'),
        el('span', { class: 'hint' }, `${plural(saves.groups.length, 'group')} · ${plural(saves.blocks.length, 'block')} · drag to reorder`),
        el('span', { class: 'spacer' }),
        el('button', { class: 'heavy', onclick: newGroup }, 'New group…')),
      el('div', { class: 'saves-scroll' },
        el('div', { class: 'ch-grid' },
          saves.groups.map(groupCard),
          el('button', { class: 'ch-card new', onclick: newGroup }, '+ New group'),
          specialCard(ALL, 'All blocks', 'Everything, in the order it was saved'),
          looseCount ? specialCard(LOOSE, 'Unsorted', 'Blocks that aren’t in any group yet. The site doesn’t show them.') : null)));
    return;
  }

  const name = group ? group.name : open === ALL ? 'All blocks' : 'Unsorted';
  $('crumb').textContent = `Saves / ${name}`;
  const list = blocksIn(open);
  const q = saves.filter.trim().toLowerCase();
  const shown = list.filter((b) => matches(b, q));
  const canAdd = open !== ALL;

  const head = group
    ? el('div', { class: 'ch-head' },
      el('input', {
        class: 'title-input', type: 'text', value: group.name, 'aria-label': 'Group name', placeholder: 'Group name',
        oninput: (e) => {
          group.name = e.target.value;
          $('crumb').textContent = `Saves / ${group.name}`;
          markSavesDirty();
        },
      }),
      el('textarea', {
        class: 'ch-desc-input', rows: 2, value: group.description || '', placeholder: 'Description: what this group collects', 'aria-label': 'Description',
        oninput: (e) => {
          group.description = e.target.value;
          markSavesDirty();
        },
      }),
      el('div', { class: 'page-meta' },
        el('span', {}, plural(list.length, 'block')),
        el('span', { class: 'url' }, `saves.shaurya.site/#${group.id}`),
        el('span', { class: 'spacer' }),
        el('button', { class: 'flat', onclick: () => deleteGroup(group) }, 'Delete group…')))
    : el('div', { class: 'ch-head' },
      el('div', { class: 'ch-title' }, name),
      el('div', { class: 'hint' }, open === ALL
        ? `${plural(list.length, 'block')} across every group.`
        : `${plural(list.length, 'block')} in no group. The site only shows blocks that are in a group, so open one and tick a group.`));

  const filter = el('input', {
    type: 'search', class: 'saves-filter', placeholder: 'Find…', value: saves.filter,
    oninput: (e) => {
      saves.filter = e.target.value;
      const pos = e.target.selectionStart;
      renderSaves();
      const again = box.querySelector('.saves-filter');
      again.focus();
      again.setSelectionRange(pos, pos);
    },
  });

  box.replaceChildren(
    el('div', { class: 'saves-bar' },
      el('button', { onclick: () => openSaves(null) }, '← All groups'),
      el('span', { class: 'spacer' }),
      filter,
      el('button', { onclick: newGroup }, 'New group…')),
    el('div', { class: 'saves-scroll', id: 'saves-scroll' },
      head,
      el('div', { class: 'blk-grid' },
        canAdd && !q ? addTile() : null,
        shown.map(blockTile)),
      list.length && !shown.length ? el('div', { class: 'empty' }, 'Nothing matches.') : null,
      !list.length && !canAdd ? el('div', { class: 'empty' }, 'No blocks yet.') : null));

  wireSavesDrop($('saves-scroll'), canAdd);
  if (scrollTo) {
    const tile = [...box.querySelectorAll('.blk')].find((t) => t._block === scrollTo);
    tile?.scrollIntoView({ block: 'nearest' });
    tile?.classList.add('fresh');
  }
}

function wireSavesDrop(node, canAdd) {
  if (!canAdd) return;
  const wanted = (e) => groupDragFrom === null && ['Files', 'text/uri-list', 'text/plain'].some((t) => e.dataTransfer?.types?.includes(t));
  node.addEventListener('dragover', (e) => {
    if (!wanted(e)) return;
    e.preventDefault();
    node.classList.add('dropping');
  });
  node.addEventListener('dragleave', (e) => {
    if (!node.contains(e.relatedTarget)) node.classList.remove('dropping');
  });
  node.addEventListener('drop', (e) => {
    if (!wanted(e)) return;
    e.preventDefault();
    node.classList.remove('dropping');
    const files = [...e.dataTransfer.files];
    if (files.length) return addImages(files);
    const text = e.dataTransfer.getData('text/uri-list').split('\n').filter((l) => l && !l.startsWith('#')).join('\n')
      || e.dataTransfer.getData('text/plain');
    addFromText(text);
  });
}

// Paste anywhere on a group (outside a text box) to add.
document.addEventListener('paste', (e) => {
  if (state.view !== 'saves' || !saves.open || saves.open === ALL || $('modal-root').children.length) return;
  if (e.target.closest?.('input, textarea, [contenteditable]')) return;
  const files = [...(e.clipboardData?.files || [])].filter(isImageFile);
  if (files.length) {
    e.preventDefault();
    addImages(files);
    return;
  }
  const text = e.clipboardData?.getData('text/plain') || '';
  if (text.trim()) {
    e.preventDefault();
    addFromText(text);
  }
});

window.addEventListener('pagehide', () => {
  if (!saves.dirty) return;
  fetch('/api/saves', {
    method: 'PUT',
    keepalive: true,
    headers: { 'X-Portfolio': '1', 'Content-Type': 'application/json' },
    body: JSON.stringify({ groups: saves.groups, blocks: saves.blocks }),
  });
});

// ---- publishing ----------------------------------------------------------

async function openSavesPublish() {
  closeAllDialogs();
  await flushSaves();
  const changes = await attempt(() => api('GET', '/api/saves/changes'));
  if (!changes) return;
  if (!changes.gitOk) return alertBox(`Git isn't happy in saves-data: ${changes.gitError}`);
  if (!changes.files.length && !changes.ahead) {
    return dialog({ title: 'Publish saves', body: el('p', {}, 'Nothing new. saves.shaurya.site already matches what’s here.'), buttons: [{ label: 'OK', primary: true, value: true }] });
  }
  const list = el('div', { class: 'change-list' },
    changes.lines.length
      ? changes.lines.map(([tag, text]) =>
        el('div', { class: 'change-row plain' },
          el('span', { class: `change-state ${tag === 'NEW' ? 'new' : tag === 'REMOVED' ? 'deleted' : ''}` }, tag),
          el('label', { title: text }, text)))
      : el('div', { class: 'change-row plain' }, el('span', {}), el('label', {}, 'Small tidy-ups')));
  const message = el('input', { type: 'text', value: changes.message });
  const go = await dialog({
    title: 'Publish to saves.shaurya.site',
    body: el('div', {},
      list,
      changes.ahead ? el('p', {}, `${plural(changes.ahead, 'earlier version')} still waiting to be sent to GitHub.`) : null,
      el('div', { class: 'field' }, el('label', {}, 'Note'), message)),
    buttons: [{ label: 'Cancel', value: false }, { label: 'Publish', primary: true, value: true }],
  });
  if (go) runPublish([], message.value.trim(), { saves: true });
  return undefined;
}
