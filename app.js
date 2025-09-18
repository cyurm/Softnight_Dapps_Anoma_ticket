// Simple utilities
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

// Storage keys
const KEY_WALLET = 'anoma_ticket_wallet';
const KEY_EVENTS = 'anoma_ticket_events';
const KEY_TICKETS = 'anoma_ticket_tickets';
const KEY_AVATAR = 'anoma_ticket_avatar'; // deprecated (avatar upload removed)
const KEY_LANG = 'anoma_ticket_lang';

const i18n = {
  en: {
    title: 'ANOMA Concert Ticket',
    subtitle: 'No-install demo DApp • open this file directly',
    createEvent: 'Create Event',
    lblEventName: 'Event Name',
    lblEventDate: 'Date',
    lblEventLocation: 'Location',
    lblEventSupply: 'Ticket Supply',
    btnCreateEvent: 'Save Event',
    eventHint: 'Events are stored locally (localStorage). On-chain integration later.',
    mintTitle: 'Mint Tickets',
    lblPickEvent: 'Pick Event',
    lblTier: 'Tier',
    lblQuantity: 'Quantity',
    btnMint: 'Mint',
    mintHint: 'Each ticket has a unique ID and QR code for check-in.',
    myTickets: 'My Tickets',
    footer: 'Demo DApp: local storage, non-custodial mock wallet',
    needWallet: 'Connect wallet first',
    selectEvent: 'Select an event',
    noEvent: 'No events yet',
    saved: 'Event saved',
    minted: 'Mint success',
    enterTarget: 'Enter destination address',
    transferred: 'Transfer success'
  },
  id: {
    title: 'ANOMA Concert Ticket',
    subtitle: 'DApp demo tanpa instalasi • buka file ini langsung',
    createEvent: 'Buat Event',
    lblEventName: 'Nama Event',
    lblEventDate: 'Tanggal',
    lblEventLocation: 'Lokasi',
    lblEventSupply: 'Supply Tiket',
    btnCreateEvent: 'Simpan Event',
    eventHint: 'Event disimpan lokal (localStorage). Integrasi on-chain Anoma dapat ditambahkan kemudian.',
    mintTitle: 'Mint Tiket',
    lblPickEvent: 'Pilih Event',
    lblTier: 'Kategori',
    lblQuantity: 'Jumlah',
    btnMint: 'Mint',
    mintHint: 'Setiap tiket memiliki ID unik dan QR code untuk check-in.',
    myTickets: 'Tiket Saya',
    footer: 'Demo DApp: penyimpanan lokal, non-custodial mock wallet',
    needWallet: 'Connect wallet terlebih dahulu',
    selectEvent: 'Pilih event',
    noEvent: 'Belum ada event',
    saved: 'Event disimpan',
    minted: 'Mint berhasil',
    enterTarget: 'Masukkan alamat tujuan',
    transferred: 'Transfer berhasil'
  }
};

function getLang(){ return localStorage.getItem(KEY_LANG) || 'en'; }
function setLang(lang){ localStorage.setItem(KEY_LANG, lang); }
function applyI18n(){
  const t = i18n[getLang()];
  if (!t) return;
  $('#txtTitle').textContent = t.title;
  // subtitle removed from UI
  $('#txtCreateEvent').textContent = t.createEvent;
  $('#lblEventName').textContent = t.lblEventName;
  $('#lblEventDate').textContent = t.lblEventDate;
  $('#lblEventLocation').textContent = t.lblEventLocation;
  $('#lblEventSupply').textContent = t.lblEventSupply;
  $('#btnCreateEvent').textContent = t.btnCreateEvent;
  $('#txtEventHint').textContent = t.eventHint;
  $('#txtMintTicket').textContent = t.mintTitle;
  $('#lblPickEvent').textContent = t.lblPickEvent;
  $('#lblTier').textContent = t.lblTier;
  $('#lblQuantity').textContent = t.lblQuantity;
  $('#btnMint').textContent = t.btnMint;
  $('#txtMintHint').textContent = t.mintHint;
  $('#txtMyTickets').textContent = t.myTickets;
  // footer summary removed from UI
  const readme = $('#lnkReadme');
  if (readme) readme.textContent = t.readme || readme.textContent;
  const sel = $('#langSelect');
  if (sel) sel.value = getLang();
}

// Mock wallet: generate pseudo address
function generateAddress() {
  const random = crypto.getRandomValues(new Uint8Array(20));
  return 'anoma_' + Array.from(random).map(b => b.toString(16).padStart(2, '0')).join('');
}

function getWallet() {
  const raw = localStorage.getItem(KEY_WALLET);
  return raw ? JSON.parse(raw) : null;
}

function connectWallet() {
  const existing = getWallet();
  if (existing) return existing;
  const address = generateAddress();
  const wallet = { address, createdAt: Date.now() };
  localStorage.setItem(KEY_WALLET, JSON.stringify(wallet));
  return wallet;
}

function disconnectWallet() {
  localStorage.removeItem(KEY_WALLET);
}

function upsertArrayStorage(key, updateFn) {
  const curr = JSON.parse(localStorage.getItem(key) || '[]');
  const next = updateFn(curr) || curr;
  localStorage.setItem(key, JSON.stringify(next));
  return next;
}

// Events
function listEvents() {
  return JSON.parse(localStorage.getItem(KEY_EVENTS) || '[]');
}

function createEvent({ name, date, location, supply }) {
  const id = 'evt_' + Math.random().toString(36).slice(2);
  const event = { id, name, date, location, supply: Number(supply), minted: 0, createdAt: Date.now() };
  const all = upsertArrayStorage(KEY_EVENTS, (arr) => [event, ...arr]);
  return { event, all };
}

// Tickets
function listTickets() {
  return JSON.parse(localStorage.getItem(KEY_TICKETS) || '[]');
}

function mintTickets({ eventId, owner, tier, qty }) {
  const events = listEvents();
  const event = events.find(e => e.id === eventId);
  if (!event) throw new Error('Event tidak ditemukan');
  const remaining = event.supply - event.minted;
  if (qty > remaining) throw new Error('Supply tidak cukup');

  const created = Array.from({ length: qty }).map(() => {
    const tokenId = 'tix_' + crypto.getRandomValues(new Uint8Array(8)).reduce((s,b)=> s + b.toString(16).padStart(2,'0'), '');
    return {
      tokenId,
      eventId,
      owner,
      tier,
      status: 'valid',
      createdAt: Date.now(),
      qrPayload: { tokenId, eventId, owner }
    };
  });

  event.minted += qty;
  localStorage.setItem(KEY_EVENTS, JSON.stringify(events));

  const all = upsertArrayStorage(KEY_TICKETS, (arr) => [...created, ...arr]);
  return created;
}

function transferTicket({ tokenId, to }) {
  const tickets = listTickets();
  const t = tickets.find(x => x.tokenId === tokenId);
  if (!t) throw new Error('Tiket tidak ditemukan');
  if (t.status !== 'valid') throw new Error('Tiket tidak valid');
  t.owner = to;
  t.qrPayload = { tokenId: t.tokenId, eventId: t.eventId, owner: to };
  localStorage.setItem(KEY_TICKETS, JSON.stringify(tickets));
  return t;
}

// UI bindings
function formatAddress(addr) {
  return addr.slice(0, 10) + '…' + addr.slice(-6);
}

function refreshWalletUI() {
  const wallet = getWallet();
  const btnConnect = $('#btnConnect');
  const info = $('#walletInfo');
  const address = $('#address');
  // avatar upload removed
  if (wallet) {
    btnConnect.classList.add('hidden');
    info.classList.remove('hidden');
    address.textContent = formatAddress(wallet.address);
  } else {
    btnConnect.classList.remove('hidden');
    info.classList.add('hidden');
    address.textContent = '';
  }
}

function refreshEventSelect() {
  const select = $('#eventSelect');
  const events = listEvents();
  select.innerHTML = '';
  if (events.length === 0) {
    const opt = document.createElement('option');
    opt.value = '';
    opt.textContent = i18n[getLang()].noEvent;
    select.appendChild(opt);
    return;
  }
  for (const e of events) {
    const opt = document.createElement('option');
    opt.value = e.id;
    opt.textContent = `${e.name} • ${e.location} • ${e.date} • ${e.minted}/${e.supply}`;
    select.appendChild(opt);
  }
}

function renderTicketCard(ticket, eventMap) {
  const tpl = $('#ticketTpl');
  const node = tpl.content.firstElementChild.cloneNode(true);
  const title = node.querySelector('.title');
  const details = node.querySelector('.details');
  const canvas = node.querySelector('.qrc');
  const input = node.querySelector('.toAddress');
  const btnTransfer = node.querySelector('.transfer');

  const ev = eventMap.get(ticket.eventId);
  title.textContent = `${ev?.name || ticket.eventId} — ${ticket.tier}`;
  details.textContent = `${ev?.location || ''} • ${ev?.date || ''} • ${ticket.tokenId.slice(0,8)}…`;

  // QR payload
  const payload = JSON.stringify({
    kind: 'ANOMA_TICKET',
    tokenId: ticket.tokenId,
    eventId: ticket.eventId,
    owner: ticket.owner,
    ts: Date.now()
  });
  QRCode.toCanvas(canvas, payload, { width: canvas.clientWidth || 220, margin: 1 }, (err) => {
    if (err) console.error(err);
  });

  input.placeholder = i18n[getLang()].enterTarget;
  btnTransfer.addEventListener('click', () => {
    const to = input.value.trim();
    if (!to) { alert(i18n[getLang()].enterTarget); return; }
    try {
      transferTicket({ tokenId: ticket.tokenId, to });
      alert(i18n[getLang()].transferred);
      refreshTicketsUI();
    } catch (e) {
      alert(e.message);
    }
  });

  return node;
}

function refreshTicketsUI() {
  const wallet = getWallet();
  const container = $('#tickets');
  container.innerHTML = '';
  if (!wallet) return;
  const tickets = listTickets().filter(t => t.owner === wallet.address);
  const events = listEvents();
  const eventMap = new Map(events.map(e => [e.id, e]));
  for (const t of tickets) {
    container.appendChild(renderTicketCard(t, eventMap));
  }
}

function bind() {
  // avatar upload removed

  $('#btnConnect').addEventListener('click', () => {
    connectWallet();
    refreshWalletUI();
    refreshTicketsUI();
  });
  $('#btnDisconnect').addEventListener('click', () => {
    disconnectWallet();
    refreshWalletUI();
    refreshTicketsUI();
  });

  $('#btnCreateEvent').addEventListener('click', () => {
    const name = $('#eventName').value.trim();
    const date = $('#eventDate').value;
    const location = $('#eventLocation').value.trim();
    const supply = Number($('#eventSupply').value);
    if (!name || !date || !location || !supply) { alert('Lengkapi data event'); return; }
    createEvent({ name, date, location, supply });
    refreshEventSelect();
    alert(i18n[getLang()].saved);
  });

  $('#btnMint').addEventListener('click', () => {
    const wallet = getWallet();
    if (!wallet) { alert(i18n[getLang()].needWallet); return; }
    const eventId = $('#eventSelect').value;
    const tier = $('#ticketTier').value;
    const qty = Number($('#mintQty').value);
    if (!eventId) { alert(i18n[getLang()].selectEvent); return; }
    try {
      mintTickets({ eventId, owner: wallet.address, tier, qty });
      refreshEventSelect();
      refreshTicketsUI();
      alert(i18n[getLang()].minted);
    } catch (e) {
      alert(e.message);
    }
  });

  $('#langSelect').addEventListener('change', (e) => {
    setLang(e.target.value);
    applyI18n();
  });

  // theme toggle: switch between black and white dominant modes
  $('#btnTheme').addEventListener('click', () => {
    const root = document.documentElement;
    const light = root.getAttribute('data-theme') === 'light';
    const next = light ? 'dark' : 'light';
    root.setAttribute('data-theme', next === 'light' ? 'light' : 'dark');
    localStorage.setItem('anoma_ticket_theme', next);
  });
}

function init() {
  // restore theme
  const savedTheme = localStorage.getItem('anoma_ticket_theme');
  if (savedTheme) {
    document.documentElement.setAttribute('data-theme', savedTheme);
  } else {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
  refreshWalletUI();
  refreshEventSelect();
  refreshTicketsUI();
  bind();
  applyI18n();
}

document.addEventListener('DOMContentLoaded', init);

