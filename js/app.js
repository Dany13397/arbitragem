// ──────────────────────────────────────────────
// CALENDAR FEED
// ──────────────────────────────────────────────
function getCalendarUrl() {
  const base = window.location.origin;
  return `${base}/api/calendar`;
}

function showCalendarModal() {
  const url = getCalendarUrl();
  document.getElementById('cal-url-display').textContent = url;
  document.getElementById('modal-calendar').style.display = 'flex';
  document.getElementById('modal-calendar').style.alignItems = 'center';
}

function closeCalendarModal() {
  document.getElementById('modal-calendar').style.display = 'none';
}

function openCalendarFeed() {
  const url = getCalendarUrl();
  window.location.href = `webcal://${url.replace(/^https?:\/\//, '')}`;
}

async function copyCalendarUrl() {
  const url = getCalendarUrl();
  try {
    await navigator.clipboard.writeText(url);
    const btn = event.target;
    const orig = btn.textContent;
    btn.textContent = '✅ Copiado!';
    setTimeout(() => { btn.textContent = orig; }, 2000);
  } catch {
    prompt('Copia este link:', url);
  }
}

// ──────────────────────────────────────────────
// SUPABASE
// ──────────────────────────────────────────────
const { createClient } = supabase;
const db = createClient(
  'https://adswzjlhxxkqqhdhjodo.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFkc3d6amxoeHhrcXFoZGhqb2RvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA5MTk1NTgsImV4cCI6MjA5NjQ5NTU1OH0.x4R7Pev8rQmYzUKmnV4kwaZGJgyDiuolt47kN1FPjx0'
);

// ──────────────────────────────────────────────
// CONFIG
// ──────────────────────────────────────────────
const MY_CODE = '1997';
const MY_NAME = 'Dany Garcez';
const KM_RATE = 0.36;
const MEAL = 17.50;
const MEAL_KM_THRESHOLD = 150;
const PERDA_SALARIAL = 30;

// Feriados nacionais de Portugal (fixos + móveis baseados na Páscoa)
function easterSunday(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const mm = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * mm + 114) / 31);
  const day = ((h + l - 7 * mm + 114) % 31) + 1;
  return new Date(y, month - 1, day);
}
const _holidayCache = {};
function isFeriadoPT(date) {
  const y = date.getFullYear();
  if (!_holidayCache[y]) {
    const set = new Set();
    [[1,1],[4,25],[5,1],[6,10],[8,15],[10,5],[11,1],[12,1],[12,8],[12,25]]
      .forEach(([m, d]) => set.add(`${m}-${d}`));
    const easter = easterSunday(y);
    [-2, 0, 60].forEach(off => { // Sexta-feira Santa, Páscoa, Corpo de Deus
      const x = new Date(easter.getFullYear(), easter.getMonth(), easter.getDate() + off);
      set.add(`${x.getMonth() + 1}-${x.getDate()}`);
    });
    _holidayCache[y] = set;
  }
  return _holidayCache[y].has(`${date.getMonth() + 1}-${date.getDate()}`);
}

// Devolve 30 se o jogo for 2ª a 6ª feira e não for feriado, senão 0
function calcPerdaSalarial(dateStr) {
  if (!dateStr) return 0;
  const [d, m, y] = dateStr.split('/');
  if (!d || !m || !y) return 0;
  const date = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
  const dow = date.getDay();
  return (dow >= 1 && dow <= 5 && !isFeriadoPT(date)) ? PERDA_SALARIAL : 0;
}

const FEES = {
  'LP': { '1A': 307.50, '2A': 307.50, '3A': 153.75, '4A': 153.75, 'CRON': 123.00 },
  'SUPERTAÇA FTS': { '1A': 307.50, '2A': 307.50, '3A': 153.75, '4A': 153.75, 'CRON': 123.00 },
  'TL FTS': { '1A': 307.50, '2A': 307.50, '3A': 153.75, '4A': 153.75, 'CRON': 123.00 },
  'TP FTS LIGA': { '1A': 307.50, '2A': 307.50, '3A': 153.75, '4A': 153.75, 'CRON': 123.00 },
  'TP FTS 2D': { '1A': 153.75, '2A': 153.75, '3A': 76.88, '4A': 76.88, 'CRON': 61.50 },
  'TP FTS 3D': { '1A': 123.00, '2A': 123.00, '3A': 61.50, '4A': 61.50, 'CRON': 51.25 },
  'TP FTS DIST': { '1A': 82.00, '2A': 82.00, '3A': 41.00, '4A': 41.00, 'CRON': 30.75 },
  'CN 2D FTS': { '1A': 153.75, '2A': 153.75, '3A': 76.88, '4A': 76.88, 'CRON': 61.50 },
  'CN 3D FTS': { '1A': 123.00, '2A': 123.00, '3A': 61.50, '4A': 61.50, 'CRON': 51.25 },
  'CN S19 I DIV FTS': { '1A': 102.50, '2A': 102.50, '3A': 51.25, '4A': 51.25, 'CRON': 41.00 },
  'CN S19 II DIV FTS': { '1A': 82.00, '2A': 82.00, '3A': 46.13, '4A': 46.13, 'CRON': 41.00 },
  'CN S17 FTS': { '1A': 66.63, '2A': 66.63, '3A': 35.88, '4A': 35.88, 'CRON': 33.31 },
  'CN S15 FTS': { '1A': 56.38, '2A': 56.38, '3A': 25.63, '4A': 25.63, 'CRON': 23.06 },
  'TN S19 FTS': { '1A': 56.38, '2A': 56.38, '3A': 25.63, '4A': 25.63, 'CRON': 23.06 },
  'TN S17 FTS': { '1A': 56.38, '2A': 56.38, '3A': 25.63, '4A': 25.63, 'CRON': 23.06 },
  'TN S15 FTS': { '1A': 56.38, '2A': 56.38, '3A': 25.63, '4A': 25.63, 'CRON': 23.06 },
  'CN FEM 1D FTS': { '1A': 87.13, '2A': 87.13, '3A': 43.56, '4A': 43.56, 'CRON': 34.85 },
  'CN FEM 2D FTS': { '1A': 61.50, '2A': 61.50, '3A': 35.88, '4A': 35.88, 'CRON': 30.75 },
  'CN FEM S19 FTS': { '1A': 41.00, '2A': 41.00, '3A': 20.50, '4A': 20.50, 'CRON': 18.45 },
  'TP FEM FTS': { '1A': 87.13, '2A': 87.13, '3A': 43.56, '4A': 43.56, 'CRON': 34.85 },
  'SUPERTAÇA FEM FTS': { '1A': 87.13, '2A': 87.13, '3A': 43.56, '4A': 43.56, 'CRON': 34.85 },
  'TL FEM FTS': { '1A': 87.13, '2A': 87.13, '3A': 43.56, '4A': 43.56, 'CRON': 34.85 },
  'INTERASS S15/S17 FTS': { '1A': 51.25, '2A': 51.25, '3A': 25.63, '4A': 25.63, 'CRON': 20.50 },
  'INTERASS FEM S17 FTS': { '1A': 51.25, '2A': 51.25, '3A': 25.63, '4A': 25.63, 'CRON': 20.50 },
  'TORNEIO SEN FTS': { '1A': 153.75, '2A': 153.75, '3A': 76.88, '4A': 76.88, 'CRON': 51.25 },
  'TORNEIO S19 FTS': { '1A': 89.18, '2A': 89.18, '3A': 44.59, '4A': 44.59, 'CRON': 35.88 },
  'TORNEIO S13-S18 FTS': { '1A': 70.21, '2A': 70.21, '3A': 35.36, '4A': 35.36, 'CRON': 28.70 },
  'JP SEN SELEÇÕES FTS': { '1A': 307.50, '2A': 307.50, '3A': 153.75, '4A': 153.75, 'CRON': 123.00 },
  'JP SEN INTERNACIONAIS FTS': { '1A': 256.25, '2A': 256.25, '3A': 128.13, '4A': 128.13, 'CRON': 102.50 },
  'JP SEN LIGA PLACARD FTS': { '1A': 153.75, '2A': 153.75, '3A': 76.88, '4A': 76.88, 'CRON': 51.25 },
  'JP SEN LIGA x 2D FTS': { '1A': 112.75, '2A': 112.75, '3A': 51.25, '4A': 51.25, 'CRON': 41.00 },
  'JP SEN 2D/3D FTS': { '1A': 51.25, '2A': 51.25, '3A': 25.63, '4A': 25.63, 'CRON': 20.50 },
  'JP JOVENS SELEÇÕES FTS': { '1A': 307.50, '2A': 307.50, '3A': 153.75, '4A': 153.75, 'CRON': 123.00 },
  'JP S19 FTS': { '1A': 71.75, '2A': 71.75, '3A': 35.88, '4A': 35.88, 'CRON': 30.75 },
  'JP S15-S18 FTS': { '1A': 51.25, '2A': 51.25, '3A': 25.63, '4A': 25.63, 'CRON': 20.50 },
  'JP FEM SELEÇÕES FTS': { '1A': 128.13, '2A': 128.13, '3A': 64.06, '4A': 64.06, 'CRON': 35.88 },
  'JP FEM SEN FTS': { '1A': 61.50, '2A': 61.50, '3A': 30.75, '4A': 30.75, 'CRON': 20.50 },
  'JP FEM S15-S21 FTS': { '1A': 41.00, '2A': 41.00, '3A': 20.50, '4A': 20.50, 'CRON': 20.50 },
  'CN FEM S15 FTS': { '1A': 41.00, '2A': 41.00, '3A': 0,       '4A': 0,      'CRON': 18.45  },
  'TN FEM FTS': { '1A': 56.38, '2A': 56.38, '3A': 0,  '4A': 0,  'CRON': 0 }
};

const MY_SURNAME = 'Garcez';
const HOME_ADDRESS = 'Rua de Santa Justa, 4705-353 Braga, Portugal';

// ──────────────────────────────────────────────
// GOOGLE MAPS
// ──────────────────────────────────────────────
// ── Tabela de km por pavilhão (aprendida dos km reais da FPF) ──
let _kmPavCache = null;       // chave -> km (null = ainda não carregada)
let _lastKmFromTable = false; // o último calcDistance veio da tabela?
function kmPavKey(venue, location) {
  const norm = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ').trim();
  const v = norm(String(venue || '').replace(/^\s*(PAV[\s.]+|P\s+)/i, ''));
  const l = (location && location !== '?') ? norm(location) : '';
  return v + '|' + l;
}
async function loadKmPav() {
  if (_kmPavCache) return _kmPavCache;
  try {
    const { data, error } = await db.from('km_pavilhoes').select('chave,km');
    if (error) throw error;
    _kmPavCache = {};
    data.forEach(r => { _kmPavCache[r.chave] = Number(r.km); });
    return _kmPavCache;
  } catch (e) {
    console.error('km_pavilhoes:', e);
    return {};
  }
}
async function saveKmPav(venue, location, km) {
  const chave = kmPavKey(venue, location);
  if (!chave.replace('|', '') || !(km > 0)) return;
  try {
    const { error } = await db.from('km_pavilhoes').upsert(
      { chave, venue: venue || null, location: location || null, km, updated_at: new Date().toISOString() },
      { onConflict: 'chave' });
    if (error) throw error;
    if (_kmPavCache) _kmPavCache[chave] = km;
  } catch (e) { console.error('km_pavilhoes:', e); }
}

async function calcDistance(venue, location) {
  // Normaliza texto: converte para Title Case para melhor geocodificação
  const titleCase = str => str.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
  // Limpa o pavilhão: remove "P"/"PAV." solto à frente; ignora local vazio ("?")
  const cleanVenue = String(venue || '').replace(/^\s*(PAV[\s.]+|P\s+)/i, '').trim();
  const cleanLoc = (location && location !== '?') ? location.trim() : '';
  if (!cleanVenue && !cleanLoc) return null;
  // 1.º: km já confirmados da FPF para este pavilhão
  _lastKmFromTable = false;
  const tbl = await loadKmPav();
  const known = tbl[kmPavKey(venue, location)];
  if (known > 0) { _lastKmFromTable = true; return known; }
  const v = titleCase(cleanVenue);
  const l = titleCase(cleanLoc);

  const tryFetch = async (destination) => {
    try {
      const res = await fetch(`/api/distance?destination=${encodeURIComponent(destination)}`);
      const data = await res.json();
      console.log('Maps response for', destination, ':', data.status, data.rows?.[0]?.elements?.[0]?.status);
      if (data.status === 'OK' && data.rows[0].elements[0].status === 'OK') {
        return Math.round(data.rows[0].elements[0].distance.value / 1000);
      }
    } catch (e) {
      console.error('Distance error:', e);
    }
    return null;
  };

  // Tentativas por ordem: pavilhão+local, só local, local+distrito implícito
  const km1 = await tryFetch([v, l, 'Portugal'].filter(Boolean).join(', '));
  if (km1 !== null) return km1;

  if (l) {
    const km2 = await tryFetch(`${l}, Portugal`);
    if (km2 !== null) return km2;
  }

  return null;
}

// ──────────────────────────────────────────────
// STATE
// ──────────────────────────────────────────────
let currentParsed = null;

// ──────────────────────────────────────────────
// PARSER
// ──────────────────────────────────────────────
function parseSMSText(sms) {
  const raw = sms.trim();
  const result = { raw };

  // Role: starts with personal code → 1A, otherwise find by surname
  const tokens = raw.split(/\s+/);
  const isMainRef = raw.startsWith(MY_CODE);
  result.myRole = isMainRef ? '1A' : null;
  result.gameId = isMainRef ? tokens[1] : tokens[0];
  // Formato "ID 2A COMP#...": função indicada no cabeçalho
  const headRole = (!isMainRef && /^[1-4]A$/i.test(tokens[1] || '')) ? tokens[1].toUpperCase() : null;
  if (headRole) result.myRole = headRole;

  // Competition: between first # and second #
  const compMatch = raw.match(/#([^#]+)#/);
  result.competition = compMatch ? compMatch[1] : '?';

  // Teams: between second # and third #
  const teamsMatch = raw.match(/#[^#]+#([^#]+)#/);
  if (teamsMatch) {
    const parts = teamsMatch[1].split('*');
    result.homeTeam = parts[0]?.trim();
    result.awayTeam = parts[1]?.trim();
  }

  // After third #: venue, location, date, officials
  const afterThird = raw.split('#').slice(3).join('#');

  // Venue: after PAV until <
  const venueMatch = afterThird.match(/PAV[\s.]+([^<]+)</i) || afterThird.match(/^([^<]+)</);
  result.venue = venueMatch ? normalizeVenue(venueMatch[1]) : '?';

  // Location: between < and >
  const locMatch = afterThird.match(/<([^>]+)>/);
  result.location = locMatch ? locMatch[1].trim() : '?';

  // Date & time
  const dtMatch = afterThird.match(/(\d{2}\/\d{2}\/\d{4})\s+(\d{2}:\d{2})/);
  result.date = dtMatch ? dtMatch[1] : '?';
  result.time = dtMatch ? dtMatch[2] : '?';

  // Officials string: everything after the time
  const afterDT = dtMatch ? afterThird.slice(afterThird.indexOf(dtMatch[0]) + dtMatch[0].length).trim() : '';

  result.officials = parseOfficials(afterDT, result.myRole);

  // Função vinda do cabeçalho: adiciona-me à lista
  if (headRole) {
    result.officials.push({ role: headRole, name: MY_NAME, phone: '', isMe: true });
  }

  // If not 1A, find role by surname in officials list
  if (!result.myRole) {
    const me = result.officials.find(o => o.name.toLowerCase().includes(MY_SURNAME.toLowerCase()));
    if (me) {
      result.myRole = me.role;
      me.isMe = true;
      me.name = MY_NAME;
    }
  }

  return result;
}

// Remove "P"/"PAV." solto à frente e passa a Title Case (ex: "P DRAGaO ARENA" → "Dragao Arena")
function normalizeVenue(str) {
  const s = String(str).replace(/^\s*(PAV[\s.]+|P\s+)/i, '').trim().replace(/\s+/g, ' ');
  return s ? s.toLowerCase().replace(/(^|[\s\-\/(])(\p{L})/gu, (m, p, c) => p + c.toUpperCase()) : '?';
}

function parseOfficials(str, myRole) {
  const officials = [];

  if (myRole === '1A') {
    officials.push({ role: '1A', name: MY_NAME, phone: '', isMe: true });
  }

  // Find all role markers and their positions
  const markerRe = /(\d[A-Z]-[A-Z]|(?<![A-Z\d])A-[A-Z]|CRO-[A-Z])/g;
  const markers = [];
  let m;
  while ((m = markerRe.exec(str)) !== null) {
    markers.push({ roleRaw: m[1], start: m.index, end: m.index + m[0].length });
  }

  markers.forEach((marker, i) => {
    // Extract segment between this marker and the next (or end of string)
    const segment = i < markers.length - 1
      ? str.slice(marker.end, markers[i + 1].start)
      : str.slice(marker.end);

    // Phone = last 9 digits in segment
    const phoneMatch = segment.match(/(\d{9})\D*$/);
    const phone = phoneMatch ? phoneMatch[1] : '';
    const namePart = phoneMatch
      ? segment.slice(0, phoneMatch.index)
      : segment;

    const posLetter = marker.roleRaw.split('-')[1];
    const name = (posLetter + ' ' + namePart.trim()).replace(/\s+/g, ' ').trim();

    const { roleRaw } = marker;
    let role;
    if (roleRaw.startsWith('2A')) role = '2A';
    else if (roleRaw.startsWith('3A')) role = '3A';
    else if (roleRaw.startsWith('4A')) role = '4A';
    else if (roleRaw.startsWith('CRO')) role = 'CRON';
    else if (/^A-/.test(roleRaw)) role = '1A';
    else role = roleRaw;

    officials.push({ role, name, phone, isMe: false });
  });

  return officials;
}

// ──────────────────────────────────────────────
// AFB PARSER
// ──────────────────────────────────────────────
const AFB_FEES = {
  'CD F5 1 DIV SEN': { '1A': 32, '2A': 30, '3A': 0, '4A': 0, 'CRON': 20 },
  'AFB JUN': { '1A': 29, '2A': 28, '3A': 0, '4A': 0, 'CRON': 19 },
  'AFB JUV': { '1A': 27, '2A': 26, '3A': 0, '4A': 0, 'CRON': 0 },
  'AFB INI': { '1A': 27, '2A': 26, '3A': 0, '4A': 0, 'CRON': 0 },
  'AFB INF': { '1A': 27, '2A': 24, '3A': 0, '4A': 0, 'CRON': 0 },
  'AFB BEN': { '1A': 27, '2A': 0, '3A': 0, '4A': 0, 'CRON': 0 }
};
// Regras AFB: km só para 1A, refeição só em jogos depois das 18h, sem perda salarial
const AFB_KM_RATE = 0.30;
const AFB_MEAL = 13;
const AFB_MEAL_AFTER_HOUR = 18;

// Calcula prémio, kms, refeição e perda salarial consoante a origem (FPF/AFB)
function calcGameCosts({ source, competition, role, date, time, km, requireKmForMeal }) {
  km = km || 0;
  if (source === 'afb') {
    const premio = (AFB_FEES[competition] || {})[role] || 0;
    const hour = parseInt(String(time || '').split(':')[0]);
    const kmTotal = role === '1A' ? km * 2 * AFB_KM_RATE : 0;
    const mealTotal = hour >= AFB_MEAL_AFTER_HOUR ? AFB_MEAL : 0;
    return { premio, kmTotal, mealTotal, perda: 0, doubleMeal: false, kmRate: AFB_KM_RATE, kmApplies: role === '1A' };
  }
  const premio = (FEES[competition] || {})[role] || 0;
  const doubleMeal = km > MEAL_KM_THRESHOLD;
  const kmTotal = km > 0 || !requireKmForMeal ? km * 2 * KM_RATE : 0;
  const mealTotal = requireKmForMeal && km <= 0 ? 0 : (doubleMeal ? MEAL * 2 : MEAL);
  return { premio, kmTotal, mealTotal, perda: calcPerdaSalarial(date), doubleMeal, kmRate: KM_RATE, kmApplies: true };
}

// AFB: a mensagem tem sempre "F5" (ex: "CD F5 1 DIV SEN"). Tudo o resto é FPF.
function isAFBSms(sms) {
  return /\bF5\b/i.test(sms);
}

function parseAFBText(sms) {
  const raw = sms.trim();
  const result = { raw, source: 'afb' };

  // Game ID: primeiro token numérico
  const tokens = raw.split(/\s+/);
  result.gameId = tokens[0];

  // Role: segundo token antes do primeiro #  ex: "2A SEN" → "2A"
  const beforeFirst = raw.split('#')[0];
  const roleMatch = beforeFirst.match(/\b([1-4]A|CRO)\b/i);
  result.myRole = roleMatch ? roleMatch[1].toUpperCase() : '?';

  // Competition: entre primeiro # e segundo #
  const compMatch = raw.match(/#([^#]+)#/);
  result.competition = compMatch ? compMatch[1].trim() : '?';

  // Teams: entre segundo # e terceiro #
  const teamsMatch = raw.match(/#[^#]+#([^#]+)#/);
  if (teamsMatch) {
    const parts = teamsMatch[1].split('*');
    result.homeTeam = parts[0]?.trim();
    result.awayTeam = parts[1]?.trim();
  }

  // A partir do terceiro #
  const afterThird = raw.split('#').slice(3).join('#');

  // Venue: PAV.NOME até <
  const venueMatch = afterThird.match(/PAV\.([^<]+)</i) || afterThird.match(/^([^<]+)</);
  result.venue = venueMatch ? venueMatch[1].trim() : '?';

  // Location: entre < e >
  const locMatch = afterThird.match(/<([^>]+)>/);
  result.location = locMatch ? locMatch[1].trim() : '?';

  // Data e hora
  const dtMatch = afterThird.match(/(\d{2}\/\d{2}\/\d{4})\s+(\d{2}:\d{2})/);
  result.date = dtMatch ? dtMatch[1] : '?';
  result.time = dtMatch ? dtMatch[2] : '?';

  // Árbitros: após a hora — formato "FUNÇÃO-INICIAL NOME{9dígitos}"
  const afterDT = dtMatch ? afterThird.slice(afterThird.indexOf(dtMatch[0]) + dtMatch[0].length).trim() : '';
  result.officials = parseAFBOfficials(afterDT, result.myRole);

  // Função não indicada no início: usa a lista; se não estou listado, sou o 1A
  if (result.myRole === '?' && !result.officials.some(o => o.isMe) && !result.officials.some(o => o.role === '1A')) {
    result.myRole = '1A';
    result.officials.unshift({ role: '1A', name: MY_NAME, phone: '', isMe: true });
  }

  return result;
}

function parseAFBOfficials(str, myRole) {
  const officials = [];
  // Padrão: ROLE-INICIAL NOME{9digitos}  ex: A-R MARTINS934270898
  const re = /([A-Z0-9]+-[A-Z])\s+([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ\s.'-]*?)(\d{9})/g;
  let m;
  while ((m = re.exec(str)) !== null) {
    const roleRaw = m[1]; // ex: A-R, CRO-J, 2A-X
    const namePart = (m[1].split('-')[1] + ' ' + m[2]).trim();
    const phone = m[3];

    let role;
    if (/^CRO/i.test(roleRaw)) role = 'CRON';
    else if (/^A-/i.test(roleRaw)) role = '1A';
    else if (/^2A/i.test(roleRaw)) role = '2A';
    else if (/^3A/i.test(roleRaw)) role = '3A';
    else if (/^4A/i.test(roleRaw)) role = '4A';
    else role = roleRaw;

    const isMe = namePart.toLowerCase().includes(MY_SURNAME.toLowerCase());
    officials.push({ role, name: isMe ? MY_NAME : namePart, phone, isMe });
  }

  // Garante que eu apareço com a função correta
  const meEntry = officials.find(o => o.isMe);
  if (meEntry) { if (myRole !== '?') meEntry.role = myRole; }
  else if (myRole && myRole !== '?') officials.push({ role: myRole === 'CRO' ? 'CRON' : myRole, name: MY_NAME, phone: '', isMe: true });

  return officials;
}


// ──────────────────────────────────────────────
// RENDER PARSED
// ──────────────────────────────────────────────
function parseSMS() {
  const sms = document.getElementById('sms-input').value;
  if (!sms.trim()) return;

  currentParsed = isAFBSms(sms) ? parseAFBText(sms) : { ...parseSMSText(sms), source: 'fpf' };

  document.getElementById('badge-comp').textContent = currentParsed.competition;
  document.getElementById('badge-role').textContent = currentParsed.myRole || '?';
  document.getElementById('header-id').textContent = '#' + currentParsed.gameId;
  document.getElementById('detail-teams').innerHTML =
    `${currentParsed.homeTeam} <span class="vs">vs</span> ${currentParsed.awayTeam}`;
  document.getElementById('detail-date').textContent = currentParsed.date;
  document.getElementById('detail-time').textContent = currentParsed.time;
  document.getElementById('detail-venue').textContent = 'Pav. ' + currentParsed.venue;
  document.getElementById('detail-location').textContent = currentParsed.location === '?' ? '—' : currentParsed.location;

  const tbody = document.getElementById('officials-body');
  tbody.innerHTML = '';
  currentParsed.officials.forEach(o => {
    const tr = document.createElement('tr');
    if (o.isMe) tr.classList.add('me');
    tr.innerHTML = `
      <td><span class="role-tag">${o.role}</span></td>
      <td>${o.isMe ? '<strong>' + o.name + '</strong>' : o.name}</td>
      <td style="font-family:monospace; color:var(--muted)">${o.phone || '—'}</td>
    `;
    tbody.appendChild(tr);
  });

  // Taça de Portugal vem sem escalão na mensagem: escolher à mão
  const needsTP = currentParsed.source === 'fpf' && currentParsed.competition.trim() === 'TP FTS';
  document.getElementById('tp-escalao-row').style.display = needsTP ? 'flex' : 'none';
  document.getElementById('tp-escalao').value = '';

  document.getElementById('km-input').value = '';
  document.getElementById('ref1a-input').value = '';
  document.getElementById('ref1a-row').style.display = currentParsed.myRole !== '1A' && currentParsed.source !== 'afb' ? 'block' : 'none';
  const saveBtn = document.querySelector('.btn-success');
  if (saveBtn) saveBtn.textContent = currentParsed.source === 'afb' ? '💾 Guardar nos jogos da AFB' : '💾 Guardar nos jogos da FPF';
  recalculate();
  document.getElementById('parsed-result').style.display = 'block';

  // Calcular distância automaticamente apenas quando sou 1A
  const kmStatus = document.getElementById('km-status');
  if (currentParsed.myRole !== '1A') return;

  kmStatus.textContent = '⏳ A calcular...';

  // Timeout de segurança: 8 segundos
  const timeout = setTimeout(() => {
    kmStatus.textContent = '⚠️ Timeout — introduz manualmente';
  }, 8000);

  calcDistance(currentParsed.venue, currentParsed.location).then(km => {
    clearTimeout(timeout);
    if (km !== null) {
      document.getElementById('km-input').value = km;
      kmStatus.textContent = _lastKmFromTable ? '✓ Tabela FPF' : '✓ Google Maps';
      recalculate();
    } else {
      kmStatus.textContent = '⚠️ Não encontrado — introduz manualmente';
    }
  }).catch(err => {
    clearTimeout(timeout);
    kmStatus.textContent = '⚠️ Erro — introduz manualmente';
    console.error('Erro Maps:', err);
  });
}

function setTPEscalao() {
  if (!currentParsed) return;
  currentParsed.competition = document.getElementById('tp-escalao').value || 'TP FTS';
  document.getElementById('badge-comp').textContent = currentParsed.competition;
  recalculate();
}

function recalculate() {
  if (!currentParsed) return;

  const km = parseFloat(document.getElementById('km-input').value) || 0;
  const comp = currentParsed.competition;
  const role = currentParsed.myRole;

  const c = calcGameCosts({ source: currentParsed.source, competition: comp, role, date: currentParsed.date, time: currentParsed.time, km });
  const { premio, kmTotal, mealTotal, doubleMeal, kmRate } = c;
  const perdaSalarial = c.perda;
  const total = premio + kmTotal + mealTotal + perdaSalarial;

  document.getElementById('double-meal-warning').style.display = doubleMeal ? 'flex' : 'none';

  const breakdown = document.getElementById('calc-breakdown');
  breakdown.innerHTML = `
    <div class="calc-line">
      <span class="desc">Prémio de jogo (${role} — ${comp})</span>
      <span class="amount">${fmt(premio)}</span>
    </div>
    <div class="calc-line">
      <span class="desc">Kms (${km} km × 2 × ${kmRate}€)${c.kmApplies ? '' : ' — só 1A'}</span>
      <span class="amount">${fmt(kmTotal)}</span>
    </div>
    <div class="calc-line">
      <span class="desc">Subsídio de refeição${doubleMeal ? ' (×2)' : ''}</span>
      <span class="amount">${fmt(mealTotal)}</span>
    </div>
    ${perdaSalarial > 0 ? `
    <div class="calc-line">
      <span class="desc">Perda salarial (dia útil)</span>
      <span class="amount">${fmt(perdaSalarial)}</span>
    </div>` : ''}
  `;

  currentParsed._km = km;
  currentParsed._premio = premio;
  currentParsed._kmTotal = kmTotal;
  currentParsed._mealTotal = mealTotal;
  currentParsed._perdaSalarial = perdaSalarial;
  currentParsed._total = total;

  document.getElementById('calc-total-amount').textContent = fmt(total);
}

function fmt(v) {
  return v.toFixed(2).replace('.', ',') + ' €';
}

// ──────────────────────────────────────────────
// SAVE
// ──────────────────────────────────────────────
async function saveNomeacao() {
  if (!currentParsed) return;
  if (currentParsed.source === 'fpf' && currentParsed.competition.trim() === 'TP FTS') {
    alert('Escolhe o escalão da Taça de Portugal antes de guardar.');
    return;
  }
  const btn = document.querySelector('.btn-success');
  btn.textContent = 'A guardar...';
  btn.disabled = true;

  // Prepend 1A to officials if we're not the main ref
  const officials = [...currentParsed.officials];
  if (currentParsed.myRole !== '1A' && currentParsed.source !== 'afb') {
    const ref1aName = document.getElementById('ref1a-input').value.trim();
    officials.unshift({ role: '1A', name: ref1aName || '—', phone: '', isMe: false });
  }

  const { error } = await db.from('nomeacoes').insert({
    game_id: currentParsed.gameId,
    competition: currentParsed.competition,
    home_team: currentParsed.homeTeam,
    away_team: currentParsed.awayTeam,
    venue: currentParsed.venue,
    location: currentParsed.location,
    date: currentParsed.date,
    time: currentParsed.time,
    my_role: currentParsed.myRole,
    officials: officials,
    km: currentParsed._km || 0,
    premio: currentParsed._premio || 0,
    km_total: currentParsed._kmTotal || 0,
    meal_total: currentParsed._mealTotal || 0,
    perda_salarial: currentParsed._perdaSalarial || 0,
    total: currentParsed._total || 0,
    source: currentParsed.source || 'fpf',
    raw: currentParsed.raw
  });

  if (error) {
    alert('Erro ao guardar: ' + error.message);
    btn.textContent = currentParsed.source === 'afb' ? '💾 Guardar nos jogos da AFB' : '💾 Guardar nos jogos da FPF';
    btn.disabled = false;
    return;
  }

  const dest = currentParsed?.source === 'afb' ? 'afb' : 'lista';
  clearSMS();
  showView(dest);
}

function clearSMS() {
  document.getElementById('sms-input').value = '';
  document.getElementById('parsed-result').style.display = 'none';
  currentParsed = null;
  toggleSmsBox(false);
}

let _manualSource = 'fpf';

function openAddManual(source) {
  _manualSource = source || 'fpf';
  ['manual-home','manual-away','manual-date','manual-time','manual-venue','manual-location','manual-km'].forEach(id => {
    document.getElementById(id).value = '';
  });
  document.getElementById('manual-competition').value = 'LP';
  document.getElementById('manual-role').value = '1A';
  document.getElementById('add-manual-overlay').classList.add('open');
}

function openAddManualAfb() { openAddManual('afb'); }

function closeAddManual(e) {
  if (e.target === document.getElementById('add-manual-overlay'))
    document.getElementById('add-manual-overlay').classList.remove('open');
}

async function saveManualNomeacao() {
  const home_team  = document.getElementById('manual-home').value.trim();
  const away_team  = document.getElementById('manual-away').value.trim();
  const date       = document.getElementById('manual-date').value.trim();
  const time       = document.getElementById('manual-time').value.trim();
  const venue      = document.getElementById('manual-venue').value.trim();
  const location   = document.getElementById('manual-location').value.trim();
  const competition= document.getElementById('manual-competition').value;
  const my_role    = document.getElementById('manual-role').value;
  const km         = parseInt(document.getElementById('manual-km').value) || 0;

  if (!home_team || !away_team || !date || !time) {
    alert('Preenche pelo menos as equipas, data e hora.');
    return;
  }

  const { premio, kmTotal, mealTotal, perda: perdaSalarial } = calcGameCosts({ source: _manualSource, competition, role: my_role, date, time, km, requireKmForMeal: true });
  const total = premio + kmTotal + mealTotal + perdaSalarial;

  const btn = document.getElementById('manual-save-btn');
  btn.textContent = 'A guardar...';
  btn.disabled = true;

  const { error } = await db.from('nomeacoes').insert({
    competition, home_team, away_team, venue, location, date, time,
    my_role, officials: [], km, premio, km_total: kmTotal, meal_total: mealTotal,
    perda_salarial: perdaSalarial, total, source: _manualSource,
    raw: `Manual: ${home_team} vs ${away_team}`
  });

  btn.textContent = '💾 Guardar';
  btn.disabled = false;

  if (error) { alert('Erro ao guardar: ' + error.message); return; }

  document.getElementById('add-manual-overlay').classList.remove('open');
  if (_manualSource === 'afb') renderAfb(); else renderLista();
}

// ──────────────────────────────────────────────
// ÉPOCA / ANO CIVIL
// ──────────────────────────────────────────────
function getCurrentSeason() {
  const now = new Date();
  const m = now.getMonth() + 1;
  const y = now.getFullYear();
  if (m >= 7) return `${String(y).slice(2)}/${String(y+1).slice(2)}`;
  return `${String(y-1).slice(2)}/${String(y).slice(2)}`;
}

function getSeason(dateStr) {
  const parts = dateStr.split('/');
  const m = parseInt(parts[1]);
  const y = parseInt(parts[2]);
  if (m >= 7) return `${String(y).slice(2)}/${String(y+1).slice(2)}`;
  return `${String(y-1).slice(2)}/${String(y).slice(2)}`;
}

function getYear(dateStr) { return dateStr.split('/')[2]; }

const _periodMode = { type: 'epoca', value: getCurrentSeason() };

function getAvailableSeasons() {
  const s = new Set(_listaCache.map(n => getSeason(n.date)));
  const cur = getCurrentSeason();
  s.add(cur);
  return [...s].sort();
}

function getAvailableYears() {
  const s = new Set(_listaCache.map(n => getYear(n.date)));
  s.add(String(new Date().getFullYear()));
  return [...s].sort();
}

function filterByPeriod(list) {
  return list.filter(n =>
    _periodMode.type === 'epoca'
      ? getSeason(n.date) === _periodMode.value
      : getYear(n.date) === _periodMode.value
  );
}

function getListByPeriod() {
  return filterByPeriod(_listaCache);
}

function setPeriodMode(type) {
  _periodMode.type = type;
  const avail = type === 'epoca' ? getAvailableSeasons() : getAvailableYears();
  const cur = type === 'epoca' ? getCurrentSeason() : String(new Date().getFullYear());
  _periodMode.value = avail.includes(cur) ? cur : avail[avail.length - 1] || cur;
  refreshCurrentView();
}

function setPeriodValue(value) {
  _periodMode.value = value;
  refreshCurrentView();
}

function refreshCurrentView() {
  const id = document.querySelector('.view.active')?.id;
  if (id === 'view-lista') { buildPeriodSelector('period-selector-lista'); renderListaContent(); }
  if (id === 'view-stats') { buildPeriodSelector('period-selector-stats'); renderStatsContent(); }
  if (id === 'view-ranking') { forceEpocaMode(); buildPeriodSelector('period-selector-class', true); renderClassContent(); if (_classSub === 'ranking') renderRankingContent(); }
}

function buildPeriodSelector(wrapperId, hideModeToggle) {
  const wrap = document.getElementById(wrapperId);
  if (!wrap) return;
  const avail = _periodMode.type === 'epoca' ? getAvailableSeasons() : getAvailableYears();
  const chips = avail.map(v =>
    `<button class="period-chip${v === _periodMode.value ? ' active' : ''}" onclick="setPeriodValue('${v}')">${v}</button>`
  ).join('');
  wrap.innerHTML = (hideModeToggle ? '' : `
    <div class="period-mode-toggle">
      <button class="period-mode-btn${_periodMode.type === 'epoca' ? ' active' : ''}" onclick="setPeriodMode('epoca')">Época</button>
      <button class="period-mode-btn${_periodMode.type === 'ano' ? ' active' : ''}" onclick="setPeriodMode('ano')">Ano Civil</button>
    </div>`) +
    `<div class="period-chips">${chips}</div>`;
}

function forceEpocaMode() {
  if (_periodMode.type === 'epoca') return;
  _periodMode.type = 'epoca';
  const avail = getAvailableSeasons();
  const cur = getCurrentSeason();
  _periodMode.value = avail.includes(cur) ? cur : (avail[avail.length - 1] || cur);
}

// ──────────────────────────────────────────────
// FILTROS
// ──────────────────────────────────────────────
const _filters = { search: '', comp: '', role: '', status: '' };

function onFilterChange() {
  _filters.search = document.getElementById('filter-search').value.trim().toLowerCase();
  _filters.role   = document.getElementById('filter-role').value;
  _filters.status = document.getElementById('filter-status').value;
  renderListaContent();
}

function setCompFilter(comp) {
  _filters.comp = _filters.comp === comp ? '' : comp;
  document.querySelectorAll('#filter-comp-chips .chip').forEach(c => {
    c.classList.toggle('active', c.dataset.comp === _filters.comp);
  });
  renderListaContent();
}

function getFilteredList() {
  const today = new Date();
  return getListByPeriod().filter(n => {
    if (_filters.search) {
      const q = _filters.search;
      const haystack = [n.home_team, n.away_team, n.venue, n.location]
        .map(v => (v || '').toLowerCase()).join(' ');
      if (!haystack.includes(q)) return false;
    }
    if (_filters.comp && n.competition !== _filters.comp) return false;
    if (_filters.role && n.my_role !== _filters.role) return false;
    if (_filters.status) {
      const isPast = parseDate(n.date) < today;
      if (_filters.status === 'done' && !isPast) return false;
      if (_filters.status === 'pending' && isPast) return false;
    }
    return true;
  });
}

function buildCompChips() {
  const comps = [...new Set(getListByPeriod().map(n => n.competition).filter(Boolean))].sort();
  const wrap = document.getElementById('filter-comp-chips');
  if (comps.length <= 1) { wrap.innerHTML = ''; return; }
  wrap.innerHTML = comps.map(c => `
    <button class="chip${_filters.comp === c ? ' active' : ''}" data-comp="${c}" onclick="setCompFilter('${c}')">${c}</button>
  `).join('');
}

// ──────────────────────────────────────────────
// LISTA
// ──────────────────────────────────────────────
async function renderLista() {
  const cont = document.getElementById('lista-content');
  cont.innerHTML = '<div style="text-align:center;padding:40px;color:var(--muted);">A carregar...</div>';

  const { data: list, error } = await db
    .from('nomeacoes')
    .select('*')
    .or('source.eq.fpf,source.is.null')
    .order('created_at', { ascending: false });

  if (error || !list) {
    // Fallback: dados guardados localmente
    const cached = localStorage.getItem('nomeacoes_cache');
    if (cached) {
      _listaCache = JSON.parse(cached).filter(n => !n.source || n.source === 'fpf');
      document.getElementById('offline-banner').classList.add('show');
    } else {
      cont.innerHTML = `<div style="text-align:center;padding:40px;color:var(--red);">Erro ao carregar: ${error?.message || 'sem ligação'}</div>`;
      return;
    }
  } else {
    _listaCache = list;
    localStorage.setItem('nomeacoes_cache', JSON.stringify(list));
    document.getElementById('offline-banner').classList.remove('show');
  }

  buildPeriodSelector('period-selector-lista');
  buildCompChips();
  renderListaContent();
}

function renderListaContent() {
  const cont = document.getElementById('lista-content');
  const periodList = getListByPeriod();
  const filtered = getFilteredList();
  const today = new Date();
  const totalEur = periodList.reduce((s, n) => s + (n.total || 0), 0);
  const upcoming = periodList.filter(n => parseDate(n.date) >= today).length;
  const past = periodList.filter(n => parseDate(n.date) < today).length;

  document.getElementById('stats-row').innerHTML = `
    <div class="stat-card">
      <div class="stat-label">Total Nomeações</div>
      <div class="stat-value">${periodList.length}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">A realizar</div>
      <div class="stat-value">${upcoming}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Realizados</div>
      <div class="stat-value">${past}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Total do período</div>
      <div class="stat-value" style="font-size:18px;">${fmt(totalEur)}</div>
    </div>
  `;

  // Filter counter
  const countEl = document.getElementById('filter-count');
  const hasActiveFilter = _filters.search || _filters.comp || _filters.role || _filters.status;
  if (hasActiveFilter) {
    countEl.style.display = 'block';
    document.getElementById('filter-count-val').textContent = filtered.length;
    document.getElementById('filter-count-total').textContent = periodList.length;
  } else {
    countEl.style.display = 'none';
  }

  if (_listaCache.length === 0) {
    cont.innerHTML = `
      <div class="empty-state">
        <div class="icon">📋</div>
        <div>Ainda não tens nomeações guardadas.</div>
        <div style="margin-top:8px; font-size:13px;">Cola uma SMS para começar.</div>
      </div>`;
    return;
  }

  if (periodList.length === 0) {
    cont.innerHTML = `
      <div class="empty-state">
        <div class="icon">📅</div>
        <div>Sem nomeações neste período.</div>
      </div>`;
    return;
  }

  if (filtered.length === 0) {
    cont.innerHTML = `
      <div class="empty-state">
        <div class="icon">🔍</div>
        <div>Nenhuma nomeação corresponde aos filtros.</div>
        <div style="margin-top:8px; font-size:13px;">Tenta ajustar a pesquisa ou os filtros.</div>
      </div>`;
    return;
  }

  // Group by month/year (usar lista filtrada)
  const monthNames = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
  const monthShort = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  const groups = {};
  filtered.forEach(n => {
    const parts = n.date.split('/');
    const key = parts[2] + '-' + parts[1];
    if (!groups[key]) groups[key] = [];
    groups[key].push(n);
  });

  const sortedKeys = Object.keys(groups).sort((a, b) => b.localeCompare(a));

  cont.innerHTML = sortedKeys.map(key => {
    const [year, month] = key.split('-');
    const monthLabel = monthNames[parseInt(month) - 1] + ' ' + year;
    const monthTotal = groups[key].reduce((s, n) => s + (n.total || 0), 0);

    const items = groups[key].map(n => {
      const d = parseDate(n.date);
      const isPast = d < today;
      const dayNum = n.date.split('/')[0];
      const monthStr = monthShort[parseInt(n.date.split('/')[1]) - 1] || '';
      return `
        <div class="nomeacao-item" onclick="openModal(${n.id})">
          <div class="date-col">
            <div class="day">${dayNum}</div>
            <div class="month">${monthStr}</div>
            <div class="time">${n.time}</div>
          </div>
          <div class="info-col">
            <div class="teams-row">${n.home_team} <span style="color:var(--muted); font-weight:400">vs</span> ${n.away_team}</div>
            <div class="meta-row">
              <span class="badge badge-lp" style="font-size:10px;">${n.competition}</span>
              &nbsp;Pav. ${n.venue} · ${n.location}
              ${n.km > 0 ? `&nbsp;<span style="color:var(--muted);font-size:11px;">· ${n.km} km</span>` : ''}
              ${n.my_role !== '1A' && n.km > 0 ? `
                ${!n.km_received ? '&nbsp;<span style="background:rgba(239,68,68,.2);color:#ef4444;border:1px solid rgba(239,68,68,.4);padding:2px 7px;border-radius:4px;font-size:10px;font-weight:700;">⚠ kms</span>' : ''}
                &nbsp;<button onclick="markKmReceived(event,${n.id},${!n.km_received})" style="background:${n.km_received ? 'rgba(34,197,94,.15)' : 'rgba(100,100,100,.15)'};color:${n.km_received ? '#22c55e' : '#8892b0'};border:1px solid ${n.km_received ? 'rgba(34,197,94,.3)' : 'rgba(136,146,176,.3)'};padding:2px 8px;border-radius:4px;font-size:10px;font-weight:700;cursor:pointer;">${n.km_received ? '✓ Recebido' : '○ Recebido'}</button>
              ` : ''}
              &nbsp;<button onclick="markNomeacaoPago(event,${n.id},${!n.paid},'fpf')" style="background:${n.paid ? 'rgba(34,197,94,.15)' : 'rgba(100,100,100,.15)'};color:${n.paid ? '#22c55e' : '#8892b0'};border:1px solid ${n.paid ? 'rgba(34,197,94,.3)' : 'rgba(136,146,176,.3)'};padding:2px 8px;border-radius:4px;font-size:10px;font-weight:700;cursor:pointer;">${n.paid ? '✓ Pago' : '○ Pago'}</button>
            </div>
          </div>
          <div class="amount-col">
            <div class="total">${fmt(n.total)}</div>
            <div class="comp" style="margin-top:4px;">${isPast ? '<span class="done-badge">Realizado</span>' : '<span class="pending-badge">Pendente</span>'}</div>
          </div>
          <button class="del-btn" onclick="deleteNomeacao(event, ${n.id})">✕</button>
        </div>`;
    }).join('');

    return `
      <div class="month-group" id="mg-${key}">
        <div class="month-label" onclick="toggleMonthGroup('${key}')">
          <span>${monthLabel}<span class="month-chevron">▼</span></span>
          <span class="month-total">${fmt(monthTotal)}</span>
        </div>
        <div class="month-items">${items}</div>
      </div>`;
  }).join('');
}

function parseDate(str) {
  const [d, m, y] = str.split('/');
  return new Date(y, m - 1, d);
}

function toggleMonthGroup(key) {
  document.getElementById('mg-' + key).classList.toggle('collapsed');
}

// ──────────────────────────────────────────────
// JOGOS PENDENTES (widget da aba Nova)
// ──────────────────────────────────────────────
async function renderNextGameWidget() {
  const el = document.getElementById('next-game-widget');
  if (!el) return;

  const { data, error } = await db.from('nomeacoes').select('*');
  if (error || !data) { el.innerHTML = ''; return; }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const upcoming = data
    .filter(n => n.date && parseDate(n.date) >= today)
    .sort((a, b) => {
      const diff = parseDate(a.date) - parseDate(b.date);
      if (diff !== 0) return diff;
      return (a.time || '').localeCompare(b.time || '');
    });

  if (!upcoming.length) { el.innerHTML = ''; return; }

  const monthNames = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];

  const items = upcoming.map((n, i) => {
    const [d, m] = n.date.split('/');
    const isFpf = !n.source || n.source === 'fpf';
    const color = isFpf ? '#ef4444' : '#4f7fff';
    return `
    <div class="nomeacao-item" style="border-left:3px solid ${color};margin-bottom:${i === upcoming.length - 1 ? '16' : '8'}px;" onclick="showView('${isFpf ? 'lista' : 'afb'}')">
      <div class="date-col">
        <div class="day">${d}</div>
        <div class="month">${monthNames[parseInt(m)-1]||''}</div>
        ${n.time ? `<div class="time">${n.time}</div>` : ''}
      </div>
      <div class="info-col">
        <div class="teams-row" style="display:flex;align-items:center;gap:6px;">
          <span style="font-size:10px;font-weight:700;color:${color};text-transform:uppercase;letter-spacing:.5px;">${isFpf ? 'FPF' : 'AFB'} · Pendente</span>
        </div>
        <div class="teams-row">${n.home_team||'?'} <span style="color:var(--muted);font-weight:400">vs</span> ${n.away_team||'?'}</div>
        <div class="meta-row">${n.venue||''}${n.location ? ' · ' + n.location : ''}${n.my_role ? ' · ' + n.my_role : ''}</div>
      </div>
    </div>`;
  }).join('');

  el.innerHTML = items;
}

// ──────────────────────────────────────────────
// MODAL
// ──────────────────────────────────────────────
let _listaCache = [];

// Procura a nomeação na lista FPF ou AFB (a janela de detalhe serve as duas)
function _findNomeacao(id) {
  return _listaCache.find(x => x.id === id) || (typeof _afbCache !== 'undefined' ? _afbCache.find(x => x.id === id) : null);
}
function _refreshNomeacoes(n) {
  if (n && n.source === 'afb') renderAfb(); else renderLista();
}

function openModal(id) {
  _modalId = id;
  const n = _findNomeacao(id);
  if (!n) return;

  const monthShort = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];

  document.getElementById('modal-badge-comp').textContent = n.competition;
  document.getElementById('modal-badge-role').textContent = n.my_role || '?';
  document.getElementById('modal-title').textContent = '#' + n.game_id;
  document.getElementById('modal-teams').innerHTML =
    `${n.home_team} <span class="vs">vs</span> ${n.away_team}`;
  document.getElementById('modal-date').textContent = n.date;
  document.getElementById('modal-time').textContent = n.time;
  document.getElementById('modal-venue').textContent = 'Pav. ' + n.venue;
  document.getElementById('modal-location').textContent = n.location;

  // Campo 1A editável quando não sou o principal
  const officials = Array.isArray(n.officials) ? n.officials : [];
  const ref1aRow = document.getElementById('modal-ref1a-row');
  if (n.my_role !== '1A' && n.source !== 'afb') {
    ref1aRow.style.display = 'block';
    const ref1a = officials.find(o => o.role === '1A');
    document.getElementById('modal-ref1a-input').value = ref1a ? ref1a.name : '';
  } else {
    ref1aRow.style.display = 'none';
  }

  document.getElementById('modal-officials').innerHTML = officials.map(o => `
    <tr${o.isMe ? ' class="me"' : ''}>
      <td><span class="role-tag">${o.role}</span></td>
      <td>${o.isMe ? '<strong>' + o.name + '</strong>' : o.name}</td>
      <td style="font-family:monospace;color:var(--muted)">${o.phone || '—'}</td>
    </tr>`).join('');

  document.getElementById('modal-km-input').value = n.km || 0;
  renderModalCalc(n.my_role, n.competition, n.km || 0, n.premio, n.km_total, n.meal_total, n.total, n.perda_salarial, n.source);
  document.getElementById('modal-overlay').classList.add('open');
}

let _modalId = null;

function renderModalCalc(role, comp, km, premio, kmTotal, mealTotal, total, perdaSalarial, source) {
  const isAfb = source === 'afb';
  const kmRate = isAfb ? AFB_KM_RATE : KM_RATE;
  const doubleMeal = !isAfb && km > MEAL_KM_THRESHOLD;
  const perda = perdaSalarial || 0;
  document.getElementById('modal-calc').innerHTML = `
    <div class="modal-calc-line">
      <span class="desc">Prémio de jogo (${role} — ${comp})</span>
      <span class="amount">${fmt(premio)}</span>
    </div>
    <div class="modal-calc-line">
      <span class="desc">Kms (${km} km × 2 × ${kmRate}€)</span>
      <span class="amount">${fmt(kmTotal)}</span>
    </div>
    <div class="modal-calc-line">
      <span class="desc">Subsídio de refeição${doubleMeal ? ' (×2)' : ''}</span>
      <span class="amount">${fmt(mealTotal)}</span>
    </div>
    ${perda > 0 ? `
    <div class="modal-calc-line">
      <span class="desc">Perda salarial (dia útil)</span>
      <span class="amount">${fmt(perda)}</span>
    </div>` : ''}
    <div class="modal-total-line">
      <span class="label">Total</span>
      <span class="amount">${fmt(total)}</span>
    </div>`;
}

async function saveRef1A() {
  const n = _findNomeacao(_modalId);
  if (!n) return;
  const name = document.getElementById('modal-ref1a-input').value.trim();
  const officials = Array.isArray(n.officials) ? [...n.officials] : [];
  const idx = officials.findIndex(o => o.role === '1A');
  if (idx >= 0) officials[idx] = { ...officials[idx], name: name || '—' };
  else officials.unshift({ role: '1A', name: name || '—', phone: '', isMe: false });

  const btn = document.querySelector('#modal-ref1a-row .btn-primary');
  btn.textContent = 'A guardar...'; btn.disabled = true;
  const { error } = await db.from('nomeacoes').update({ officials }).eq('id', _modalId);
  btn.textContent = 'Guardar'; btn.disabled = false;
  if (error) { alert('Erro: ' + error.message); return; }

  // Atualiza cache local
  n.officials = officials;
  document.getElementById('modal-officials').innerHTML = officials.map(o => `
    <tr${o.isMe ? ' class="me"' : ''}>
      <td><span class="role-tag">${o.role}</span></td>
      <td>${o.isMe ? '<strong>' + o.name + '</strong>' : o.name}</td>
      <td style="font-family:monospace;color:var(--muted)">${o.phone || '—'}</td>
    </tr>`).join('');
}

function previewModalCalc() {
  const n = _findNomeacao(_modalId);
  if (!n) return;
  const km = parseFloat(document.getElementById('modal-km-input').value) || 0;
  const { premio, kmTotal, mealTotal, perda: perdaSalarial } = calcGameCosts({ source: n.source, competition: n.competition, role: n.my_role, date: n.date, time: n.time, km });
  renderModalCalc(n.my_role, n.competition, km, premio, kmTotal, mealTotal, premio + kmTotal + mealTotal + perdaSalarial, perdaSalarial, n.source);
}

async function saveModalKm() {
  const n = _findNomeacao(_modalId);
  if (!n) return;
  const km = parseFloat(document.getElementById('modal-km-input').value) || 0;
  const { premio, kmTotal, mealTotal, perda: perdaSalarial } = calcGameCosts({ source: n.source, competition: n.competition, role: n.my_role, date: n.date, time: n.time, km });
  const total = premio + kmTotal + mealTotal + perdaSalarial;

  const btn = document.querySelector('#modal .btn-primary');
  btn.textContent = 'A guardar...';
  btn.disabled = true;

  const { error } = await db.from('nomeacoes').update({ km, km_total: kmTotal, meal_total: mealTotal, perda_salarial: perdaSalarial, total }).eq('id', _modalId);

  btn.textContent = 'Guardar';
  btn.disabled = false;

  if (error) { alert('Erro: ' + error.message); return; }

  n.km = km; n.km_total = kmTotal; n.meal_total = mealTotal; n.perda_salarial = perdaSalarial; n.total = total;
  if (n.source !== 'afb') saveKmPav(n.venue, n.location, km); // aprende os km deste pavilhão
  renderModalCalc(n.my_role, n.competition, km, premio, kmTotal, mealTotal, total, perdaSalarial, n.source);
  _refreshNomeacoes(n);
}

function closeModal(e) {
  if (e.target === document.getElementById('modal-overlay')) {
    document.getElementById('modal-overlay').classList.remove('open');
    // reset edit mode on close
    document.getElementById('modal-view-normal').style.display = '';
    document.getElementById('modal-view-edit').style.display = 'none';
    document.getElementById('modal-edit-btn').textContent = '✏️ Editar';
  }
}

function toggleEditMode() {
  const normal = document.getElementById('modal-view-normal');
  const edit = document.getElementById('modal-view-edit');
  const btn = document.getElementById('modal-edit-btn');
  const isEditing = edit.style.display !== 'none';
  if (isEditing) {
    normal.style.display = '';
    edit.style.display = 'none';
    btn.textContent = '✏️ Editar';
  } else {
    const n = _findNomeacao(_modalId);
    if (!n) return;
    document.getElementById('edit-home').value = n.home_team || '';
    document.getElementById('edit-away').value = n.away_team || '';
    document.getElementById('edit-date').value = n.date || '';
    document.getElementById('edit-time').value = n.time || '';
    document.getElementById('edit-venue').value = n.venue || '';
    document.getElementById('edit-location').value = n.location || '';
    const compSel = document.getElementById('edit-competition');
    if (!window._fpfCompOptions) window._fpfCompOptions = compSel.innerHTML;
    if (n.source === 'afb') {
      const comps = Object.keys(AFB_FEES);
      if (n.competition && !comps.includes(n.competition)) comps.push(n.competition);
      compSel.innerHTML = comps.map(c => `<option value="${c}">${c}</option>`).join('');
    } else {
      compSel.innerHTML = window._fpfCompOptions;
      if (n.competition && ![...compSel.options].some(o => o.value === n.competition)) {
        compSel.add(new Option(n.competition, n.competition));
      }
    }
    compSel.value = n.competition || compSel.options[0]?.value;
    document.getElementById('edit-role').value = n.my_role || '1A';
    normal.style.display = 'none';
    edit.style.display = '';
    btn.textContent = '← Voltar';
  }
}

async function saveEditNomeacao() {
  const n = _findNomeacao(_modalId);
  if (!n) return;

  const home_team   = document.getElementById('edit-home').value.trim();
  const away_team   = document.getElementById('edit-away').value.trim();
  const date        = document.getElementById('edit-date').value.trim();
  const time        = document.getElementById('edit-time').value.trim();
  const venue       = document.getElementById('edit-venue').value.trim();
  const location    = document.getElementById('edit-location').value.trim();
  const competition = document.getElementById('edit-competition').value;
  const my_role     = document.getElementById('edit-role').value;

  if (!home_team || !away_team || !date || !time) {
    alert('Preenche pelo menos as equipas, data e hora.');
    return;
  }

  // Recalcular honorários se competição ou função mudou
  const km = n.km || 0;
  const { premio, kmTotal: km_total, mealTotal: meal_total, perda: perda_salarial } = calcGameCosts({ source: n.source, competition, role: my_role, date, time, km });
  const total = premio + km_total + meal_total + perda_salarial;

  const btn = document.getElementById('edit-save-btn');
  btn.textContent = 'A guardar...'; btn.disabled = true;

  const { error } = await db.from('nomeacoes').update({
    home_team, away_team, date, time, venue, location,
    competition, my_role, premio, km_total, meal_total, perda_salarial, total
  }).eq('id', _modalId);

  btn.textContent = '💾 Guardar alterações'; btn.disabled = false;
  if (error) { alert('Erro: ' + error.message); return; }

  // Atualiza cache local
  Object.assign(n, { home_team, away_team, date, time, venue, location, competition, my_role, premio, km_total, meal_total, perda_salarial, total });

  // Volta ao modo normal com dados atualizados
  toggleEditMode();
  openModal(_modalId);
  _refreshNomeacoes(n);
}

async function markKmReceived(e, id, value) {
  e.stopPropagation();
  const { error } = await db.from('nomeacoes').update({ km_received: value }).eq('id', id);
  if (error) { alert('Erro: ' + error.message); return; }
  renderLista();
}

async function markNomeacaoPago(e, id, value, source) {
  e.stopPropagation();
  const { error } = await db.from('nomeacoes').update({ paid: value }).eq('id', id);
  if (error) { alert('Erro: ' + error.message); return; }
  if (source === 'afb') renderAfb(); else renderLista();
}

async function deleteNomeacao(e, id) {
  e.stopPropagation();
  if (!confirm('Remover esta nomeação?')) return;
  const { error } = await db.from('nomeacoes').delete().eq('id', id);
  if (error) { alert('Erro ao remover: ' + error.message); return; }
  renderLista();
}

// ──────────────────────────────────────────────
// ESTATÍSTICAS
// ──────────────────────────────────────────────
let _monthChart = null;
let _statsSub = 'financeiro';

function showStatsSub(sub) {
  _statsSub = sub;
  ['financeiro', 'recibos', 'jogos'].forEach(x => {
    document.getElementById('stats-pane-' + x).style.display = sub === x ? '' : 'none';
    document.getElementById('stats-sub-' + x).className = 'period-mode-btn' + (sub === x ? ' active' : '');
  });
  if (sub === 'jogos') renderStatsContent();
  if (sub === 'recibos') { renderRecibos(); renderCat(); }
  updateFab();
}

async function loadAllData() {
  // Todos os jogos (FPF + AFB) e recibos (FPF + CAT) + valores reais por mês
  const [nomRes, recibosRes, catRes] = await Promise.all([
    db.from('nomeacoes').select('*').order('created_at', { ascending: false }),
    db.from('outros_recibos').select('*').order('date', { ascending: false }),
    db.from('cat_atividades').select('*').order('date', { ascending: false }),
    loadRealTransfers(),
  ]);

  if (!nomRes.error && nomRes.data) {
    _allNomeacoesCache = nomRes.data;
  } else if (!_allNomeacoesCache.length && _listaCache.length) {
    _allNomeacoesCache = _listaCache;
  }
  if (!recibosRes.error && recibosRes.data) _allRecibosCache = recibosRes.data;
  if (!catRes.error && catRes.data) _allCatCache = catRes.data;
}

async function renderStats() {
  await loadAllData();
  buildPeriodSelector('period-selector-stats');
  renderStatsContent();
}

let _allNomeacoesCache = [];
let _allRecibosCache = [];
let _allCatCache = [];

function sumList(list) {
  return {
    count:        list.length,
    total:        list.reduce((s, n) => s + (n.total || 0), 0),
    premio:       list.reduce((s, n) => s + (n.premio || 0), 0),
    km_total:     list.reduce((s, n) => s + (n.km_total || 0), 0),
    meal_total:   list.reduce((s, n) => s + (n.meal_total || 0), 0),
    perda:        list.reduce((s, n) => s + (n.perda_salarial || 0), 0),
    km:           list.reduce((s, n) => s + (n.km || 0), 0),
  };
}

// ── Detalhe das caixas das estatísticas ──
let _statDetails = {};
const _esc = v => String(v ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

function statClick(id, title, items, showZero = false, action = null) {
  _statDetails[id] = { title, items, showZero, action };
  return `onclick="openStatDetail('${id}')"`;
}

function gameStatItem(n, field = 'total') {
  return { date: n.date, title: `${n.home_team} vs ${n.away_team}`,
    sub: [n.competition, n.my_role, (n.source === 'afb' ? 'AFB' : 'FPF')].filter(Boolean).join(' · '),
    amount: n[field] || 0 };
}
function reciboStatItem(r, field = 'total') {
  const t = (r.type || '').toUpperCase();
  const title = r.type === 'selecao' || (!r.type && r.home_team) ? `${r.home_team} vs ${r.away_team}` : (r.description || t || 'Recibo');
  return { date: r.date, title, sub: `Recibo ${t || 'FPF'} · ${r.paid ? '✓ recebido' : '○ pendente'}`, amount: r[field] || 0 };
}
function catStatItem(r) {
  return { date: r.date, title: r.activity || 'Atividade CAT', sub: `CAT${r.description ? ' · ' + r.description : ''} · ${r.paid ? '✓ recebido' : '○ pendente'}`, amount: r.total || 0 };
}

// Marca em bloco como pagos os itens de um cartão (ex.: tudo o que falta receber da FPF num mês)
async function runStatAction(id) {
  const d = _statDetails[id];
  if (!d || !d.action || !d.action.rows.length) return;
  const rows = d.action.rows;
  const total = rows.reduce((s, r) => s + (r.o.total || 0), 0);
  if (!confirm(`${d.action.label}?\n${rows.length} item(ns), ${fmt(total)}`)) return;
  const by = {};
  rows.forEach(r => (by[r.table] = by[r.table] || []).push(r));
  try {
    for (const [table, rs] of Object.entries(by)) {
      const { error } = await db.from(table).update({ paid: true }).in('id', rs.map(r => r.o.id));
      if (error) throw error;
      rs.forEach(r => { r.o.paid = true; });
    }
  } catch (e) {
    alert('Erro ao marcar como pago: ' + (e.message || e));
  }
  closeStatDetail();
  renderMonthSummary();
}

function openStatDetail(id) {
  const d = _statDetails[id];
  if (!d) return;
  const items = d.items.filter(i => d.showZero || i.amount > 0)
    .sort((a, b) => parseDate(b.date || '01/01/1970') - parseDate(a.date || '01/01/1970'));
  const total = items.reduce((s, i) => s + i.amount, 0);
  document.getElementById('stat-detail-title').textContent = d.title;
  document.getElementById('stat-detail-body').innerHTML = items.length ? `
    <div style="display:flex;flex-direction:column;gap:8px;">
      ${items.map(i => `
        <div style="display:flex;justify-content:space-between;gap:12px;align-items:center;padding:10px 12px;background:var(--surface2);border-radius:10px;">
          <div style="min-width:0;">
            <div style="font-size:11px;color:var(--muted);">${_esc(i.date)}</div>
            <div style="font-size:13px;font-weight:600;">${_esc(i.title)}</div>
            <div style="font-size:11px;color:var(--muted);">${_esc(i.sub)}</div>
          </div>
          <div style="font-family:Consolas,monospace;font-weight:700;white-space:nowrap;">${fmt(i.amount)}</div>
        </div>`).join('')}
    </div>
    <div style="display:flex;justify-content:space-between;margin-top:14px;padding-top:12px;border-top:1px solid var(--border);font-weight:700;">
      <span>Total (${items.length})</span>
      <span style="font-family:Consolas,monospace;color:var(--accent);">${fmt(total)}</span>
    </div>
    ${d.action && d.action.rows.length ? `<button class="btn btn-primary" style="width:100%;margin-top:14px;" onclick="runStatAction('${id}')">✓ ${_esc(d.action.label)}</button>` : ''}` : '<div class="empty-state"><div>Sem itens.</div></div>';
  document.getElementById('stat-detail-overlay').classList.add('open');
}
function closeStatDetail() {
  document.getElementById('stat-detail-overlay').classList.remove('open');
}

function renderFinanceSection(elId, label, color, sums, showPerda, games = []) {
  const { count, total, premio, km_total, meal_total, perda } = sums;
  const pct = v => total ? Math.round(v / total * 100) : 0;
  const rows = [
    { l: 'Prémios',         v: premio,    c: '#4f7fff' },
    { l: 'Kms',             v: km_total,  c: '#7c3aed' },
    { l: 'Refeição',        v: meal_total,c: '#22c55e' },
    { l: 'Perda Salarial',  v: perda,     c: '#f59e0b' },
  ].filter(r => r.v > 0);
  const maxBar = Math.max(...rows.map(r => r.v), 1);

  return `
    <div style="background:var(--surface);border:1px solid ${color}44;border-left:3px solid ${color};border-radius:var(--radius);padding:14px 16px;margin-bottom:16px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <span style="font-size:13px;font-weight:700;color:${color};">${label}</span>
        <span style="font-size:18px;font-weight:700;font-family:Consolas,monospace;color:var(--text);">${fmt(total)}</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px;margin-bottom:12px;">
        <div class="stat-card" ${statClick(`fin-${elId}-total`, `${label} — Jogos`, games.map(g => gameStatItem(g, 'total')))} style="padding:8px 10px;">
          <div class="stat-label">Jogos</div>
          <div class="stat-value" style="font-size:18px;">${count}</div>
        </div>
        <div class="stat-card" ${statClick(`fin-${elId}-premio`, `${label} — Prémios`, games.map(g => gameStatItem(g, 'premio')))} style="padding:8px 10px;">
          <div class="stat-label">Prémios</div>
          <div class="stat-value" style="font-size:16px;">${fmt(premio)}</div>
          <div style="font-size:10px;color:var(--muted);">${pct(premio)}%</div>
        </div>
        <div class="stat-card" ${statClick(`fin-${elId}-km_total`, `${label} — Kms`, games.map(g => gameStatItem(g, 'km_total')))} style="padding:8px 10px;">
          <div class="stat-label">Kms</div>
          <div class="stat-value" style="font-size:16px;">${fmt(km_total)}</div>
          <div style="font-size:10px;color:var(--muted);">${pct(km_total)}%</div>
        </div>
        <div class="stat-card" ${statClick(`fin-${elId}-meal_total`, `${label} — Refeição`, games.map(g => gameStatItem(g, 'meal_total')))} style="padding:8px 10px;">
          <div class="stat-label">Refeição</div>
          <div class="stat-value" style="font-size:16px;">${fmt(meal_total)}</div>
          <div style="font-size:10px;color:var(--muted);">${pct(meal_total)}%</div>
        </div>
        ${perda > 0 ? `<div class="stat-card" ${statClick(`fin-${elId}-perda_salarial`, `${label} — Perda Sal.`, games.map(g => gameStatItem(g, 'perda_salarial')))} style="padding:8px 10px;">
          <div class="stat-label">Perda Sal.</div>
          <div class="stat-value" style="font-size:16px;">${fmt(perda)}</div>
          <div style="font-size:10px;color:var(--muted);">${pct(perda)}%</div>
        </div>` : ''}
      </div>
      ${rows.map(r => `
        <div class="breakdown-bar-row">
          <div class="bar-label">${r.l}</div>
          <div class="bar-track"><div class="bar-fill" style="width:${Math.round(r.v/maxBar*100)}%;background:${r.c}"></div></div>
          <div class="bar-value">${fmt(r.v)}</div>
        </div>`).join('')}
    </div>`;
}

// ── Valores reais por mês (guardados na base de dados; localStorage só como cópia local) ──
const _RT_LS = { liquido: 'real_net' };
function _rtLocal(tipo) {
  try { return JSON.parse(localStorage.getItem(_RT_LS[tipo]) || '{}'); } catch (e) { return {}; }
}
function _rtMirror(tipo) {
  try { localStorage.setItem(_RT_LS[tipo], JSON.stringify(_realTransfers[tipo])); } catch (e) {}
}
let _realTransfers = { liquido: _rtLocal('liquido') };
async function loadRealTransfers() {
  try {
    const { data, error } = await db.from('transferencias_reais').select('tipo,mes,valor');
    if (error) throw error;
    const remote = { liquido: {} };
    data.forEach(r => { if (remote[r.tipo]) remote[r.tipo][r.mes] = Number(r.valor); });
    // Migração única: sobe para a BD o que só existia neste dispositivo
    if (!localStorage.getItem('real_transfers_migrated')) {
      const up = [];
      ['liquido'].forEach(t => Object.entries(_rtLocal(t)).forEach(([mes, valor]) => {
        if (remote[t][mes] === undefined && typeof valor === 'number') { up.push({ tipo: t, mes, valor }); remote[t][mes] = valor; }
      }));
      if (up.length) {
        const r = await db.from('transferencias_reais').upsert(up, { onConflict: 'tipo,mes' });
        if (r.error) throw r.error;
      }
      localStorage.setItem('real_transfers_migrated', '1');
    }
    _realTransfers = remote;
    _rtMirror('liquido');
  } catch (e) {
    console.error('transferencias_reais:', e); // mantém a cópia local
  }
}
async function saveRealTransfer(tipo, k, val) {
  const n = parseFloat(String(val).replace(',', '.'));
  if (isNaN(n)) delete _realTransfers[tipo][k]; else _realTransfers[tipo][k] = n;
  _rtMirror(tipo);
  try {
    const { error } = isNaN(n)
      ? await db.from('transferencias_reais').delete().eq('tipo', tipo).eq('mes', k)
      : await db.from('transferencias_reais').upsert({ tipo, mes: k, valor: n, updated_at: new Date().toISOString() }, { onConflict: 'tipo,mes' });
    if (error) throw error;
  } catch (e) {
    alert('Não foi possível guardar na base de dados: ' + (e.message || e));
  }
}
function incomeDiffColor(d) {
  return Math.abs(d) < 0.005 ? 'var(--muted)' : d > 0 ? '#22c55e' : '#ef4444';
}
// ── Líquido FPF: estimativa de retenção e transferência real (guardada na base de dados) ──
const IRS_RETENCAO = 0.23;
let _netEst = {};
function loadRealNet() { return _realTransfers.liquido; }
function netDiffHTML(k) {
  const v = loadRealNet()[k];
  if (v === undefined || v === null || !_netEst[k]) return '<span style="color:var(--muted);">—</span>';
  const d = v - _netEst[k].net;
  return `<span style="color:${incomeDiffColor(d)};">${d > 0.005 ? '+' : ''}${fmt(d)}</span>`;
}
function updateNetTotals() {
  const real = loadRealNet();
  let r = 0, a = 0, any = false;
  Object.keys(_netEst).forEach(k => {
    if (real[k] !== undefined && real[k] !== null) { any = true; r += real[k]; a += _netEst[k].net; }
  });
  const rt = document.getElementById('net-real-total'), dt = document.getElementById('net-diff-total');
  if (!rt || !dt) return;
  rt.textContent = any ? fmt(r) : '—';
  const d = r - a;
  dt.innerHTML = any ? `<span style="color:${incomeDiffColor(d)};">${d > 0.005 ? '+' : ''}${fmt(d)}</span>` : '—';
}
function setRealNet(k, val) {
  saveRealTransfer('liquido', k, val);
  const el = document.getElementById('net-diff-' + k);
  if (el) el.innerHTML = netDiffHTML(k);
  updateNetTotals();
}

// ── Resumo do mês ──
let _summaryMonth = null;
function setSummaryMonth(k) { _summaryMonth = k; renderMonthSummary(); }
// ── Resumo da época (Início) ──
function renderSeasonSummary() {
  const el = document.getElementById('s-season-summary');
  if (!el) return;
  const noms = _allNomeacoesCache.length ? _allNomeacoesCache : _listaCache;
  const seasons = [...new Set([...noms, ..._allRecibosCache, ..._allCatCache].map(x => x.date && getSeason(x.date)).filter(Boolean))].sort();
  if (!seasons.length) { el.innerHTML = ''; return; }
  const cur = getCurrentSeason();
  const ep = seasons.includes(cur) ? cur : seasons[seasons.length - 1];
  document.getElementById('s-season-title').textContent = 'Época ' + ep;

  const inS = l => l.filter(x => x.date && getSeason(x.date) === ep);
  const games = inS(noms);
  const recs = [...inS(_allRecibosCache), ...inS(_allCatCache)];
  const sum = (l, f = 'total') => l.reduce((a, x) => a + (x[f] || 0), 0);
  const total = sum(games) + sum(recs);
  const paid = sum([...games, ...recs].filter(x => x.paid));
  const avg = games.length ? sum(games) / games.length : 0;
  const km = sum(games, 'km');

  const compMap = {};
  games.forEach(g => {
    const c = compMap[g.competition] || (compMap[g.competition] = { count: 0, total: 0, source: g.source || 'fpf', list: [] });
    c.count++; c.total += g.total || 0; c.list.push(g);
  });
  const comps = Object.entries(compMap).sort((a, b) => b[1].count - a[1].count);

  el.innerHTML = `
    <div class="stats-grid month-summary">
      <div class="big-stat"><div class="label">Total da época</div><div class="value">${fmt(total)}</div>
        <div class="sub">${games.length} jogo${games.length !== 1 ? 's' : ''}${recs.length ? ' · ' + recs.length + ' recibo' + (recs.length !== 1 ? 's' : '') : ''}</div></div>
      <div class="big-stat"><div class="label">Média por jogo</div><div class="value">${fmt(avg)}</div>
        <div class="sub">só jogos</div></div>
      <div class="big-stat"><div class="label">Km percorridos</div><div class="value">${Math.round(km).toLocaleString('pt')}</div>
        <div class="sub">${games.length ? Math.round(km / games.length) : 0} km por jogo</div></div>
      <div class="big-stat"><div class="label">Já recebido</div><div class="value" style="color:#22c55e;">${fmt(paid)}</div>
        <div class="sub">${total > 0 ? Math.round(paid / total * 100) : 0}% do total</div></div>
    </div>
    ${comps.length ? `<div class="comp-list" style="margin-top:12px;">${comps.map(([comp, d], i) => `
      <div class="comp-row" ${statClick('ep-comp-' + i, comp + ' — ' + d.source.toUpperCase(), d.list.map(g => gameStatItem(g)), true)}>
        <span class="badge badge-lp" style="${d.source === 'afb' ? 'background:rgba(79,127,255,.15);color:#4f7fff;border-color:rgba(79,127,255,.3);' : ''}">${_esc(comp)}</span>
        <span class="comp-name" style="font-size:10px;color:var(--muted);">${d.source.toUpperCase()}</span>
        <span class="comp-count">${d.count} jogo${d.count !== 1 ? 's' : ''}</span>
        <span class="comp-total">${fmt(d.total)}</span>
      </div>`).join('')}</div>` : ''}`;
}

function renderMonthSummary() {
  const el = document.getElementById('s-month-summary');
  if (!el) return;
  const mNames = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
  const mk = d => String(d || '').split('/').slice(1).reverse().join('-');
  const noms = _allNomeacoesCache.length ? _allNomeacoesCache : _listaCache;
  const keys = [...new Set([...noms, ..._allRecibosCache, ..._allCatCache].map(x => mk(x.date)).filter(Boolean))].sort().reverse();
  if (!keys.length) { el.innerHTML = '<div class="empty-state"><div>Sem dados.</div></div>'; return; }
  const now = new Date();
  const cur = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
  if (!_summaryMonth || !keys.includes(_summaryMonth)) _summaryMonth = keys.includes(cur) ? cur : keys[0];
  const k = _summaryMonth;

  const inM = l => l.filter(x => mk(x.date) === k);
  const fpfG = inM(noms).filter(n => !n.source || n.source === 'fpf');
  const afbG = inM(noms).filter(n => n.source === 'afb');
  const recF = inM(_allRecibosCache), recC = inM(_allCatCache);
  const sum = (l, f = 'total') => l.reduce((a, x) => a + (x[f] || 0), 0);

  const grossFpf = sum(fpfG) + sum(recF);
  const grossAfb = sum(afbG) + sum(recC);
  const irs = grossFpf * IRS_RETENCAO;
  const netFpf = grossFpf - irs;
  const all = [...fpfG, ...afbG, ...recF, ...recC];
  const paid = sum(all.filter(x => x.paid));
  // Por receber, separado por instituição (itens para o detalhe ao clicar)
  const pendFpfItems = [...fpfG.filter(x => !x.paid).map(g => gameStatItem(g)), ...recF.filter(x => !x.paid).map(reciboStatItem)];
  const pendAfbItems = [...afbG.filter(x => !x.paid).map(g => gameStatItem(g)), ...recC.filter(x => !x.paid).map(catStatItem)];
  const pendFpfRows = [...fpfG.filter(x => !x.paid).map(o => ({ table: 'nomeacoes', o })), ...recF.filter(x => !x.paid).map(o => ({ table: 'outros_recibos', o }))];
  const pendAfbRows = [...afbG.filter(x => !x.paid).map(o => ({ table: 'nomeacoes', o })), ...recC.filter(x => !x.paid).map(o => ({ table: 'cat_atividades', o }))];
  const sumI = l => l.reduce((a, i) => a + i.amount, 0);
  const mLabel = mNames[parseInt(k.split('-')[1]) - 1];
  const real = loadRealNet()[k];
  const nGames = fpfG.length + afbG.length;
  const kmDone = sum([...fpfG, ...afbG], 'km');

  const [y, mo] = k.split('-');
  el.innerHTML = `
    <div style="margin-bottom:10px;">
      <select onchange="setSummaryMonth(this.value)" style="background:var(--surface2);border:1px solid var(--border);border-radius:6px;color:var(--text);padding:6px 10px;font-size:13px;">
        ${keys.map(x => { const [yy, mm] = x.split('-'); return `<option value="${x}"${x === k ? ' selected' : ''}>${mNames[parseInt(mm) - 1]} ${yy}</option>`; }).join('')}
      </select>
    </div>
    <div class="stats-grid month-summary">
      <div class="big-stat"><div class="label">Total do mês</div><div class="value">${fmt(grossFpf + grossAfb)}</div>
        <div class="sub">${nGames} jogo${nGames !== 1 ? 's' : ''} · ${fpfG.length} FPF · ${afbG.length} AFB · ${Math.round(kmDone)} km</div></div>
      <div class="big-stat"><div class="label">FPF bruto</div><div class="value">${fmt(grossFpf)}</div>
        <div class="sub">IRS ${Math.round(IRS_RETENCAO * 100)}%: −${fmt(irs)}</div></div>
      <div class="big-stat"><div class="label">FPF líquido previsto</div><div class="value">${fmt(netFpf)}</div>
        <div class="sub">${real !== undefined ? 'Transferência real: ' + fmt(real) + ' (' + (real - netFpf > 0.005 ? '+' : '') + fmt(real - netFpf) + ')' : 'Sem transferência real registada'}</div></div>
      <div class="big-stat"><div class="label">AFB</div><div class="value">${fmt(grossAfb)}</div>
        <div class="sub">${afbG.length} jogo${afbG.length !== 1 ? 's' : ''}${recC.length ? ' · ' + recC.length + ' CAT' : ''}</div></div>
      <div class="big-stat"><div class="label">Já recebido</div><div class="value" style="color:#22c55e;">${fmt(paid)}</div>
        <div class="sub">marcado como pago</div></div>
      <div class="big-stat" ${statClick('ms-pend-fpf', 'Por receber FPF — ' + mLabel, pendFpfItems, false, { label: 'Marcar tudo de ' + mLabel + ' (FPF) como pago', rows: pendFpfRows })}><div class="label">Por receber FPF</div><div class="value" style="color:#f59e0b;">${fmt(sumI(pendFpfItems))}</div>
        <div class="sub">${pendFpfItems.length} por pagar · toca para ver</div></div>
      <div class="big-stat" ${statClick('ms-pend-afb', 'Por receber AFB — ' + mLabel, pendAfbItems, false, { label: 'Marcar tudo de ' + mLabel + ' (AFB) como pago', rows: pendAfbRows })}><div class="label">Por receber AFB</div><div class="value" style="color:#f59e0b;">${fmt(sumI(pendAfbItems))}</div>
        <div class="sub">${pendAfbItems.length} por pagar · toca para ver</div></div>
    </div>`;
}

function renderStatsContent() {
  const all  = filterByPeriod(_allNomeacoesCache.length ? _allNomeacoesCache : _listaCache);
  const fpf  = all.filter(n => !n.source || n.source === 'fpf');
  const afb  = all.filter(n => n.source === 'afb');

  const sumsAll = sumList(all);
  const sumsFpf = sumList(fpf);
  const sumsAfb = sumList(afb);

  // ── Recibos (Outros Recibos FPF + CAT) ──
  const recibosFpf = filterByPeriod(_allRecibosCache);
  const cat        = filterByPeriod(_allCatCache);

  const sumRecibos = list => ({
    count:   list.length,
    total:   list.reduce((s, r) => s + (r.total || 0), 0),
    paid:    list.filter(r => r.paid).reduce((s, r) => s + (r.total || 0), 0),
    pending: list.filter(r => !r.paid).reduce((s, r) => s + (r.total || 0), 0),
  });
  const sRecibosFpf = sumRecibos(recibosFpf);
  const sRecibosCat = sumRecibos(cat);
  const sRecibosAll = { count: sRecibosFpf.count + sRecibosCat.count, total: sRecibosFpf.total + sRecibosCat.total };

  // ── Resumo financeiro (jogos + recibos) ──
  const grandFpf   = sumsFpf.total + sRecibosFpf.total;
  const grandAfb   = sumsAfb.total + sRecibosCat.total;
  const grandTotal = grandFpf + grandAfb;

  _statDetails = {};
  const itFpf = [...fpf.map(g => gameStatItem(g)), ...recibosFpf.map(r => reciboStatItem(r))];
  const itAfb = [...afb.map(g => gameStatItem(g)), ...cat.map(catStatItem)];
  const itRecFpf = recibosFpf.map(r => reciboStatItem(r));
  const itCat = cat.map(catStatItem);

  document.getElementById('s-finance-cards').innerHTML = `
    <div class="big-stat" ${statClick('tot-all', 'Total Combinado', [...itFpf, ...itAfb])}>
      <div class="label">Total Combinado</div>
      <div class="value">${fmt(grandTotal)}</div>
      <div class="sub">${sumsAll.count} jogo${sumsAll.count !== 1 ? 's' : ''} · ${sRecibosAll.count} recibo${sRecibosAll.count !== 1 ? 's' : ''}</div>
    </div>
    <div class="big-stat" ${statClick('tot-fpf', 'FPF', itFpf)}>
      <div class="label">FPF</div>
      <div class="value">${fmt(grandFpf)}</div>
      <div class="sub">${sumsFpf.count} jogo${sumsFpf.count !== 1 ? 's' : ''} · ${sRecibosFpf.count} recibo${sRecibosFpf.count !== 1 ? 's' : ''}</div>
    </div>
    <div class="big-stat" ${statClick('tot-afb', 'AFB', itAfb)}>
      <div class="label">AFB</div>
      <div class="value">${fmt(grandAfb)}</div>
      <div class="sub">${sumsAfb.count} jogo${sumsAfb.count !== 1 ? 's' : ''} · ${sRecibosCat.count} recibo${sRecibosCat.count !== 1 ? 's' : ''}</div>
    </div>`;

  document.getElementById('s-breakdown').innerHTML =
    renderFinanceSection('s-fpf-detail', 'FPF', '#ef4444', sumsFpf, undefined, fpf) +
    renderFinanceSection('s-afb-detail', 'AFB', '#4f7fff', sumsAfb, undefined, afb);

  // ── A receber por mês líquido (FPF): bruto − IRS sobre o bruto todo (kms incluídos) ──
  {
    const mNames = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
    const nm = {};
    const addNet = r => {
      const k = String(r.date || '').split('/').slice(1).reverse().join('-');
      if (!k) return;
      const m = nm[k] || (nm[k] = { gross: 0 });
      m.gross  += r.total || 0;
    };
    fpf.forEach(addNet);
    recibosFpf.forEach(addNet);

    const keys = Object.keys(nm).sort().reverse();
    _netEst = {};
    keys.forEach(k => {
      const m = nm[k];
      const taxable = m.gross; // a FPF retém IRS sobre o valor todo, kms incluídos
      const irs = taxable * IRS_RETENCAO;
      _netEst[k] = { gross: m.gross, taxable, irs, net: m.gross - irs };
    });
    const real = loadRealNet();
    const f = k => _netEst[k];
    const tot = field => keys.reduce((s, k) => s + f(k)[field], 0);

    document.getElementById('s-monthly-net').innerHTML = keys.length ? `
      <div class="chart-box" style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:13px;font-family:Consolas,monospace;">
          <thead><tr style="color:var(--muted);font-size:11px;text-transform:uppercase;font-family:inherit;">
            <th style="text-align:left;padding:6px;">Mês</th>
            <th style="text-align:right;padding:6px;">Bruto</th>
            <th style="text-align:right;padding:6px;">Tributável</th>
            <th style="text-align:right;padding:6px;">IRS ${Math.round(IRS_RETENCAO * 100)}%</th>
            <th style="text-align:right;padding:6px;">Líquido</th>
            <th style="text-align:right;padding:6px;">Transferência real</th>
            <th style="text-align:right;padding:6px;">Diferença</th>
          </tr></thead>
          <tbody>
            ${keys.map(k => {
              const [y, mo] = k.split('-');
              const e = f(k);
              return `<tr style="border-top:1px solid var(--border);">
                <td style="padding:8px 6px;font-family:inherit;">${mNames[parseInt(mo) - 1]} ${y}</td>
                <td style="text-align:right;padding:8px 6px;">${fmt(e.gross)}</td>
                <td style="text-align:right;padding:8px 6px;">${fmt(e.taxable)}</td>
                <td style="text-align:right;padding:8px 6px;color:#ef4444;">−${fmt(e.irs)}</td>
                <td style="text-align:right;padding:8px 6px;font-weight:700;">${fmt(e.net)}</td>
                <td style="text-align:right;padding:4px 6px;"><input type="number" step="0.01" min="0" value="${real[k] ?? ''}" placeholder="0,00" onchange="setRealNet('${k}', this.value)" style="width:90px;text-align:right;background:var(--surface2);border:1px solid var(--border);border-radius:6px;color:var(--text);padding:4px 6px;font-family:inherit;font-size:13px;"></td>
                <td id="net-diff-${k}" style="text-align:right;padding:8px 6px;">${netDiffHTML(k)}</td>
              </tr>`;
            }).join('')}
          </tbody>
          <tfoot><tr style="border-top:2px solid var(--border);font-weight:700;">
            <td style="padding:8px 6px;">Total</td>
            <td style="text-align:right;padding:8px 6px;">${fmt(tot('gross'))}</td>
            <td style="text-align:right;padding:8px 6px;">${fmt(tot('taxable'))}</td>
            <td style="text-align:right;padding:8px 6px;color:#ef4444;">−${fmt(tot('irs'))}</td>
            <td style="text-align:right;padding:8px 6px;">${fmt(tot('net'))}</td>
            <td id="net-real-total" style="text-align:right;padding:8px 6px;"></td>
            <td id="net-diff-total" style="text-align:right;padding:8px 6px;"></td>
          </tr></tfoot>
        </table>
        <div style="font-size:11px;color:var(--muted);margin-top:10px;">Estimativa: a FPF retém ${Math.round(IRS_RETENCAO * 100)}% de IRS sobre o bruto todo (prémios, kms, refeições, perda salarial). Inclui jogos e recibos FPF.</div>
      </div>` : '<div class="empty-state"><div>Sem dados no período.</div></div>';
    updateNetTotals();
  }

  document.getElementById('s-recibos-cards').innerHTML = `
    <div class="big-stat" ${statClick('rec-all', 'Total Recibos', [...itRecFpf, ...itCat])}>
      <div class="label">Total Recibos</div>
      <div class="value">${fmt(sRecibosAll.total)}</div>
      <div class="sub">${sRecibosAll.count} recibo${sRecibosAll.count !== 1 ? 's' : ''}</div>
    </div>
    <div class="big-stat" ${statClick('rec-fpf', 'Outros Recibos FPF', itRecFpf)}>
      <div class="label">Outros Recibos FPF</div>
      <div class="value">${fmt(sRecibosFpf.total)}</div>
      <div class="sub">${sRecibosFpf.count} recibo${sRecibosFpf.count !== 1 ? 's' : ''}</div>
    </div>
    <div class="big-stat" ${statClick('rec-cat', 'CAT Futsal', itCat)}>
      <div class="label">CAT Futsal</div>
      <div class="value">${fmt(sRecibosCat.total)}</div>
      <div class="sub">${sRecibosCat.count} recibo${sRecibosCat.count !== 1 ? 's' : ''}</div>
    </div>`;

  const recibosBar = (label, color, s, items) => {
    if (s.count === 0) return '';
    return `
    <div style="background:var(--surface);border:1px solid ${color}44;border-left:3px solid ${color};border-radius:var(--radius);padding:14px 16px;margin-bottom:16px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <span style="font-size:13px;font-weight:700;color:${color};">${label}</span>
        <span style="font-size:18px;font-weight:700;font-family:Consolas,monospace;color:var(--text);">${fmt(s.total)}</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px;">
        <div class="stat-card" ${statClick('rb-' + label + '-all', label, items)} style="padding:8px 10px;">
          <div class="stat-label">Recibos</div>
          <div class="stat-value" style="font-size:18px;">${s.count}</div>
        </div>
        <div class="stat-card" ${statClick('rb-' + label + '-paid', label + ' — Recebido', items.filter(i => i.sub.includes('✓')))} style="padding:8px 10px;">
          <div class="stat-label">✓ Recebido</div>
          <div class="stat-value" style="font-size:16px;color:#22c55e;">${fmt(s.paid)}</div>
        </div>
        <div class="stat-card" ${statClick('rb-' + label + '-pend', label + ' — Pendente', items.filter(i => i.sub.includes('○')))} style="padding:8px 10px;">
          <div class="stat-label">○ Pendente</div>
          <div class="stat-value" style="font-size:16px;color:#8892b0;">${fmt(s.pending)}</div>
        </div>
      </div>
    </div>`;
  };

  document.getElementById('s-recibos-breakdown').innerHTML =
    recibosBar('Outros Recibos FPF', '#ef4444', sRecibosFpf, itRecFpf) +
    recibosBar('CAT Futsal', '#4f7fff', sRecibosCat, itCat);

  // ── Jogos por mês (FPF vs AFB) ──
  const monthNames = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  const monthMapFpf = {}, monthMapAfb = {};
  fpf.forEach(n => { const k = n.date.split('/').slice(1).reverse().join('-'); monthMapFpf[k] = (monthMapFpf[k]||0)+1; });
  afb.forEach(n => { const k = n.date.split('/').slice(1).reverse().join('-'); monthMapAfb[k] = (monthMapAfb[k]||0)+1; });
  const allMonths = [...new Set([...Object.keys(monthMapFpf), ...Object.keys(monthMapAfb)])].sort();
  const monthLabels = allMonths.map(k => { const [y,m] = k.split('-'); return monthNames[parseInt(m)-1]+' '+y.slice(2); });

  if (_monthChart) _monthChart.destroy();
  const ctx = document.getElementById('s-chart-months').getContext('2d');
  _monthChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: monthLabels,
      datasets: [
        { label: 'FPF', data: allMonths.map(k => monthMapFpf[k]||0), backgroundColor: 'rgba(239,68,68,.8)', borderRadius: 4, borderSkipped: false },
        { label: 'AFB', data: allMonths.map(k => monthMapAfb[k]||0), backgroundColor: 'rgba(79,127,255,.8)', borderRadius: 4, borderSkipped: false }
      ]
    },
    options: {
      onClick: (evt, els) => {
        if (!els || !els.length) return;
        const k = allMonths[els[0].index];
        const src = els[0].datasetIndex === 0 ? 'FPF' : 'AFB';
        const list = (src === 'FPF' ? fpf : afb).filter(g => g.date.split('/').slice(1).reverse().join('-') === k);
        const id = 'jg-month-' + src + '-' + k;
        statClick(id, src + ' — ' + monthLabels[els[0].index], list.map(g => gameStatItem(g)), true);
        openStatDetail(id);
      },
      plugins: { legend: { display: true, labels: { color: '#8892b0', boxWidth: 12 } } },
      scales: {
        x: { ticks: { color: '#8892b0' }, grid: { color: '#2e3250' }, stacked: false },
        y: { ticks: { color: '#8892b0', stepSize: 1 }, grid: { color: '#2e3250' }, beginAtZero: true }
      }
    }
  });

  // ── Jogos por competição (todos) ──
  const compMap = {};
  all.forEach(n => {
    if (!compMap[n.competition]) compMap[n.competition] = { count: 0, total: 0, source: n.source || 'fpf' };
    compMap[n.competition].count++;
    compMap[n.competition].total += n.total || 0;
  });
  const sortedComps = Object.entries(compMap).sort((a,b) => b[1].count - a[1].count);
  document.getElementById('s-comp-list').innerHTML = sortedComps.map(([comp, d], i) => `
    <div class="comp-row" ${statClick('jg-comp-' + i, comp + ' — ' + d.source.toUpperCase(), all.filter(g => g.competition === comp).map(g => gameStatItem(g)), true)}>
      <span class="badge badge-lp" style="${d.source==='afb'?'background:rgba(79,127,255,.15);color:#4f7fff;border-color:rgba(79,127,255,.3);':''}">${comp}</span>
      <span class="comp-name" style="font-size:10px;color:var(--muted);">${d.source.toUpperCase()}</span>
      <span class="comp-count">${d.count} jogo${d.count !== 1 ? 's' : ''}</span>
      <span class="comp-total">${fmt(d.total)}</span>
    </div>`).join('');

  // ── Deslocações (todos) ──
  const totalKm = sumsAll.km;
  const avgKm   = sumsAll.count ? Math.round(totalKm / sumsAll.count) : 0;
  document.getElementById('s-total-km').textContent = totalKm.toLocaleString('pt');
  document.getElementById('s-avg-km').textContent   = avgKm.toLocaleString('pt');

  const locMap = {};
  all.forEach(n => { if (n.location) locMap[n.location] = (locMap[n.location] || 0) + 1; });
  document.getElementById('s-locations').innerHTML = Object.entries(locMap).sort((a,b) => b[1]-a[1]).map(([loc, cnt], i) => `
    <div class="location-pill" ${statClick('jg-loc-' + i, 'Jogos em ' + loc, all.filter(g => g.location === loc).map(g => gameStatItem(g)), true)}><span>${loc}</span><span class="loc-count">${cnt}×</span></div>`).join('');

  // ── Jogos por função (todos) ──
  const roleMap = {};
  all.forEach(n => { if (n.my_role) roleMap[n.my_role] = (roleMap[n.my_role] || 0) + 1; });
  const roleOrder = ['1A', '2A', '3A', '4A', 'CRON'];
  const sortedRoles = Object.entries(roleMap).sort((a,b) => roleOrder.indexOf(a[0]) - roleOrder.indexOf(b[0]));
  const maxRole = Math.max(...sortedRoles.map(r => r[1]), 1);
  document.getElementById('s-roles').innerHTML = sortedRoles.map(([role, cnt]) => `
    <div class="colleague-row" ${statClick('jg-role-' + role, 'Jogos como ' + role, all.filter(g => g.my_role === role).map(g => gameStatItem(g)), true)}>
      <span class="role-tag">${role}</span>
      <div class="col-bar" style="flex:1;margin:0 12px;"><div class="col-bar-fill" style="width:${Math.round(cnt/maxRole*100)}%"></div></div>
      <span class="col-count">${cnt} jogo${cnt !== 1 ? 's' : ''}</span>
    </div>`).join('');

  // ── Colegas de equipa ──
  const colMap = {};
  all.forEach(n => {
    (Array.isArray(n.officials) ? n.officials : []).forEach(o => {
      if (!o.isMe && o.name && o.name !== '—') colMap[o.name] = (colMap[o.name] || 0) + 1;
    });
  });
  const sortedCols = Object.entries(colMap).sort((a,b) => b[1]-a[1]).slice(0, 15);
  const maxCol = sortedCols[0]?.[1] || 1;
  document.getElementById('s-colleagues').innerHTML = sortedCols.map(([name, cnt], i) => `
    <div class="colleague-row" ${statClick('jg-col-' + i, 'Jogos com ' + name, all.filter(g => Array.isArray(g.officials) && g.officials.some(o => !o.isMe && o.name === name)).map(g => gameStatItem(g)), true)}>
      <span class="col-name">${name}</span>
      <div class="col-bar"><div class="col-bar-fill" style="width:${Math.round(cnt/maxCol*100)}%"></div></div>
      <span class="col-count">${cnt}×</span>
    </div>`).join('');
}

// ──────────────────────────────────────────────
// NAVIGATION
// ──────────────────────────────────────────────
// 'lista' = Jogos/FPF, 'afb' = Jogos/AFB, 'jogos' = Jogos (último filtro usado)
let _jogosFiltro = localStorage.getItem('jogos_filtro') || 'fpf';
function showView(name) {
  let filtro = null;
  if (name === 'lista') { name = 'lista'; filtro = 'fpf'; }
  else if (name === 'afb') { name = 'lista'; filtro = 'afb'; }
  else if (name === 'jogos') { name = 'lista'; filtro = _jogosFiltro; }
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('view-' + name).classList.add('active');
  const idx = { nova: 0, lista: 1, stats: 2, ranking: 3 }[name] ?? 0;
  document.querySelectorAll('.tab-btn')[idx].classList.add('active');
  const navBtn = document.getElementById('nav-' + name);
  if (navBtn) navBtn.classList.add('active');
  window.scrollTo({ top: 0, behavior: 'instant' });
  if (name === 'nova') renderInicio();
  if (name === 'lista') setJogosFiltro(filtro);
  if (name === 'stats') renderStats();
  if (name === 'ranking') renderClass();
  updateFab();
}

// ── Início ──
async function renderInicio() {
  renderNextGameWidget();
  await loadAllData();
  renderMonthSummary();
  renderSeasonSummary();
}
function toggleSmsBox(show) {
  const box = document.getElementById('sms-box');
  const open = show === undefined ? box.style.display === 'none' : show;
  box.style.display = open ? '' : 'none';
  if (open) setTimeout(() => document.getElementById('sms-input').focus(), 50);
}

// ── Botão flutuante "+" (Jogos e Dinheiro → Recibos) ──
function fabOptions() {
  const v = document.querySelector('.view.active')?.id;
  if (v === 'view-lista') {
    const fpf = { label: '+ Jogo FPF', fn: () => openAddManual() };
    const afb = { label: '+ Jogo AFB', fn: () => openAddManualAfb() };
    return _jogosFiltro === 'fpf' ? [fpf] : _jogosFiltro === 'afb' ? [afb] : [fpf, afb];
  }
  if (v === 'view-stats' && _statsSub === 'recibos') {
    return [{ label: '+ Recibo FPF', fn: () => openAddRecibo() }, { label: '+ CAT', fn: () => openAddCat() }];
  }
  return [];
}
function closeFabMenu() { document.getElementById('fab-menu').style.display = 'none'; }
function updateFab() {
  document.getElementById('fab-add').style.display = fabOptions().length ? '' : 'none';
  closeFabMenu();
}
function fabAdd() {
  const o = fabOptions();
  if (!o.length) return;
  if (o.length === 1) { o[0].fn(); return; }
  const m = document.getElementById('fab-menu');
  if (m.style.display !== 'none') { closeFabMenu(); return; }
  m.innerHTML = o.map((x, i) => `<button class="btn btn-primary" onclick="fabPick(${i})">${x.label}</button>`).join('');
  m.style.display = 'flex';
}
function fabPick(i) { const o = fabOptions(); closeFabMenu(); if (o[i]) o[i].fn(); }

// ── Jogos: filtro FPF | AFB | Todos ──
function setJogosFiltro(f) {
  if (!['fpf', 'afb', 'todos'].includes(f)) f = 'fpf';
  _jogosFiltro = f;
  try { localStorage.setItem('jogos_filtro', f); } catch (e) {}
  document.getElementById('fpf-pane-nomeacoes').style.display = f === 'afb' ? 'none' : '';
  document.getElementById('afb-pane-nomeacoes').style.display = f === 'fpf' ? 'none' : '';
  ['fpf', 'afb', 'todos'].forEach(x => {
    document.getElementById('jogos-f-' + x).className = 'period-mode-btn' + (x === f ? ' active' : '');
  });
  if (f !== 'afb') renderLista();
  if (f !== 'fpf') renderAfb();
  updateFab();
}

// ──────────────────────────────────────────────
// CAT ACTIVITIES
// ──────────────────────────────────────────────
const CAT_ACTIVITIES = [
  { label: 'Elaboração testes escritos',       value: 35 },
  { label: 'Correção testes escritos',          value: 25 },
  { label: 'Preparação de formação ARA',        value: 40 },
  { label: 'Preparação de formação (outras)',   value: 25 },
  { label: 'Formação/provas até meio dia',      value: 25 },
  { label: 'Formação/provas dia inteiro',       value: 40 },
  { label: 'Análise relatórios OBS',            value: 25 },
  { label: 'Reclamações Arb (testes escritos)', value: 25 },
  { label: 'Reclamações Arb (Relatórios OBS)',  value: 40 },
  { label: 'Preparação do treino',              value: 25 },
  { label: 'Dinamização do treino',             value: 25 },
];

let _editingCatId = null;

function openAddCat() {
  _editingCatId = null;
  const sel = document.getElementById('cat-activity');
  sel.innerHTML = CAT_ACTIVITIES.map((a, i) =>
    `<option value="${i}">${a.label} — ${fmt(a.value)}</option>`
  ).join('');
  document.getElementById('cat-date').value = '';
  document.getElementById('cat-desc').value = '';
  document.getElementById('cat-modal-title').textContent = 'Nova Atividade CAT';
  document.getElementById('cat-save-btn').textContent = '💾 Guardar';
  document.getElementById('cat-overlay').classList.add('open');
  onCatActivityChange();
}

function openEditCat(e, id) {
  e.stopPropagation();
  const r = _catCache.find(x => x.id === id);
  if (!r) return;
  _editingCatId = id;
  const sel = document.getElementById('cat-activity');
  sel.innerHTML = CAT_ACTIVITIES.map((a, i) =>
    `<option value="${i}">${a.label} — ${fmt(a.value)}</option>`
  ).join('');
  const idx = CAT_ACTIVITIES.findIndex(a => a.label === r.activity);
  sel.value = idx >= 0 ? idx : 0;
  document.getElementById('cat-date').value = r.date || '';
  document.getElementById('cat-desc').value = r.description || '';
  document.getElementById('cat-modal-title').textContent = 'Editar Atividade CAT';
  document.getElementById('cat-save-btn').textContent = '💾 Guardar alterações';
  document.getElementById('cat-overlay').classList.add('open');
  updateCatPreview();
}

function onCatActivityChange() {
  updateCatPreview();
}

function updateCatPreview() {
  const idx = parseInt(document.getElementById('cat-activity').value);
  const act = CAT_ACTIVITIES[idx];
  if (!act) return;

  document.getElementById('cat-preview-lines').innerHTML = `<div>Honorário: ${fmt(act.value)}</div>`;
  document.getElementById('cat-preview-total').textContent = fmt(act.value);
  document.getElementById('cat-preview').style.display = '';
}

async function saveCat() {
  const idx  = parseInt(document.getElementById('cat-activity').value);
  const act  = CAT_ACTIVITIES[idx];
  const date = document.getElementById('cat-date').value.trim();
  if (!act || !date) { alert('Preenche a data.'); return; }

  const description = document.getElementById('cat-desc').value.trim();

  const row = {
    activity: act.label,
    value: act.value,
    date,
    total: act.value,
    description,
  };

  const btn = document.getElementById('cat-save-btn');
  const savingLabel = btn.textContent;
  btn.disabled = true;
  const { error } = _editingCatId
    ? await db.from('cat_atividades').update(row).eq('id', _editingCatId)
    : await db.from('cat_atividades').insert([row]);
  btn.disabled = false;
  btn.textContent = savingLabel;

  if (error) { alert('Erro ao guardar: ' + error.message); return; }
  _editingCatId = null;
  document.getElementById('cat-overlay').classList.remove('open');
  renderCat();
}

async function deleteCat(e, id) {
  e.stopPropagation();
  if (!confirm('Eliminar esta atividade?')) return;
  await db.from('cat_atividades').delete().eq('id', id);
  renderCat();
}

async function markCatPago(e, id, value) {
  e.stopPropagation();
  const { error } = await db.from('cat_atividades').update({ paid: value }).eq('id', id);
  if (error) { alert('Erro: ' + error.message); return; }
  renderCat();
}

let _catCache = [];

async function renderCat() {
  const cont = document.getElementById('cat-content');
  cont.innerHTML = '<div style="text-align:center;padding:40px;color:var(--muted);">A carregar...</div>';

  const { data: list, error } = await db
    .from('cat_atividades')
    .select('*')
    .order('date', { ascending: false });

  if (error || !list) {
    _catCache = [];
    cont.innerHTML = '<div style="text-align:center;padding:40px;color:var(--red);">Erro ao carregar.</div>';
    return;
  }

  _catCache = list;

  const totalVal = list.reduce((s, r) => s + (r.total || 0), 0);
  document.getElementById('cat-stats-row').innerHTML = `
    <div class="stat-card"><div class="stat-label">Atividades</div><div class="stat-value">${list.length}</div></div>
    <div class="stat-card"><div class="stat-label">Total CAT</div><div class="stat-value" style="font-size:18px;">${fmt(totalVal)}</div></div>`;

  if (list.length === 0) {
    cont.innerHTML = '<div class="empty-state"><div class="icon">📋</div><div>Sem atividades CAT.</div></div>';
    return;
  }

  // Agrupar por mês/ano (mais recente primeiro), como nos jogos
  const monthNames = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
  const groups = {};
  list.forEach(r => {
    const p = (r.date || '').split('/');
    const key = p.length === 3 ? p[2] + '-' + p[1] : '0000-00';
    (groups[key] = groups[key] || []).push(r);
  });
  const dayOf = r => parseInt((r.date || '').split('/')[0]) || 0;

  cont.innerHTML = Object.keys(groups).sort((a, b) => b.localeCompare(a)).map(key => {
    const [year, month] = key.split('-');
    const monthLabel = key === '0000-00' ? 'Sem data' : monthNames[parseInt(month) - 1] + ' ' + year;
    const rows = groups[key].sort((a, b) => dayOf(b) - dayOf(a));
    const monthTotal = rows.reduce((s, r) => s + (r.total || 0), 0);
    const items = rows.map(r => `
    <div class="nomeacao-item" onclick="openEditCat(event,${r.id})">
      <div class="date-col">
        <div class="day">${(r.date||'').split('/')[0]||''}</div>
        <div class="month">${['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'][parseInt((r.date||'').split('/')[1])-1]||''}</div>
      </div>
      <div class="info-col">
        <div class="teams-row">${r.activity}</div>
        ${r.description ? `<div class="meta-row" style="color:var(--muted);font-size:11px;">${r.description}</div>` : ''}
        <div class="meta-row">
          <button onclick="markCatPago(event,${r.id},${!r.paid})" style="background:${r.paid ? 'rgba(34,197,94,.15)' : 'rgba(100,100,100,.15)'};color:${r.paid ? '#22c55e' : '#8892b0'};border:1px solid ${r.paid ? 'rgba(34,197,94,.3)' : 'rgba(136,146,176,.3)'};padding:2px 8px;border-radius:4px;font-size:10px;font-weight:700;cursor:pointer;">${r.paid ? '✓ Pago' : '○ Pago'}</button>
        </div>
      </div>
      <div class="amount-col"><div class="total">${fmt(r.total||0)}</div></div>
      <button class="del-btn" onclick="openEditCat(event,${r.id})" title="Editar">✎</button>
      <button class="del-btn" onclick="deleteCat(event,${r.id})">✕</button>
    </div>`).join('');
    return `
      <div class="month-group" id="mg-cat-${key}">
        <div class="month-label" onclick="toggleMonthGroup('cat-${key}')">
          <span>${monthLabel}<span class="month-chevron">▼</span></span>
          <span class="month-total">${fmt(monthTotal)}</span>
        </div>
        <div class="month-items">${items}</div>
      </div>`;
  }).join('');
}

// ──────────────────────────────────────────────
// OUTROS RECIBOS
// ──────────────────────────────────────────────
let _reciboType = 'selecao';
let _editingReciboId = null;
let _recibosCache = [];

function setReciboType(type) {
  _reciboType = type;
  const selFields = ['recibo-f-home','recibo-f-away','recibo-f-time','recibo-f-role','recibo-f-venue','recibo-f-location','recibo-f-comp','recibo-f-premio'];
  const araFields = ['recibo-f-desc'];
  selFields.forEach(id => document.getElementById(id).style.display = type === 'selecao' ? '' : 'none');
  araFields.forEach(id => document.getElementById(id).style.display = type === 'selecao' ? 'none' : '');
  document.getElementById('recibo-type-selecao').className = type === 'selecao' ? 'btn btn-primary' : 'btn btn-ghost';
  document.getElementById('recibo-type-ara').className     = type === 'ara'     ? 'btn btn-primary' : 'btn btn-ghost';
  document.getElementById('recibo-type-emd').className     = type === 'emd'     ? 'btn btn-primary' : 'btn btn-ghost';
  document.getElementById('recibo-desc').placeholder = type === 'emd' ? 'ex: EMD — Exame Médico' : 'ex: ARA — Braga vs Porto';
}

function openAddRecibo() {
  _editingReciboId = null;
  _reciboType = 'selecao';
  ['recibo-date','recibo-km','recibo-meal-total','recibo-perda','recibo-home','recibo-away','recibo-time','recibo-venue','recibo-location','recibo-comp','recibo-desc'].forEach(id => {
    document.getElementById(id).value = '';
  });
  document.getElementById('recibo-premio').value = '';
  document.getElementById('recibo-role').value = '1A';
  setReciboType('selecao');
  document.getElementById('recibo-modal-title').textContent = 'Novo Recibo';
  document.getElementById('recibo-save-btn').textContent = '💾 Guardar';
  document.getElementById('recibo-overlay').classList.add('open');
}

function openEditRecibo(e, id) {
  e.stopPropagation();
  const r = _recibosCache.find(x => x.id === id);
  if (!r) return;
  _editingReciboId = id;
  document.getElementById('recibo-date').value     = r.date || '';
  document.getElementById('recibo-km').value       = r.km || '';
  document.getElementById('recibo-meal-total').value = r.meal_total || '';
  document.getElementById('recibo-perda').value       = r.perda_salarial || '';
  document.getElementById('recibo-home').value     = r.home_team || '';
  document.getElementById('recibo-away').value     = r.away_team || '';
  document.getElementById('recibo-time').value     = r.time || '';
  document.getElementById('recibo-role').value     = r.my_role || '1A';
  document.getElementById('recibo-venue').value    = r.venue || '';
  document.getElementById('recibo-location').value = r.location || '';
  document.getElementById('recibo-comp').value     = r.competition || '';
  document.getElementById('recibo-premio').value   = r.premio || '';
  document.getElementById('recibo-desc').value     = r.description || '';
  setReciboType(r.type || 'selecao');
  document.getElementById('recibo-modal-title').textContent = 'Editar Recibo';
  document.getElementById('recibo-save-btn').textContent = '💾 Guardar alterações';
  document.getElementById('recibo-overlay').classList.add('open');
}

function closeReciboModal(e) {
  if (e.target === document.getElementById('recibo-overlay'))
    document.getElementById('recibo-overlay').classList.remove('open');
}

async function saveRecibo() {
  const date = document.getElementById('recibo-date').value.trim();
  const km   = parseInt(document.getElementById('recibo-km').value) || 0;
  if (!date) { alert('Preenche a data.'); return; }

  const kmTotal        = km > 0 ? km * KM_RATE : 0;
  const mealTotal      = parseFloat(document.getElementById('recibo-meal-total').value) || 0;
  const perdaSalarial  = parseFloat(document.getElementById('recibo-perda').value) || 0;

  let row = { type: _reciboType, date, km, km_total: kmTotal, meal_total: mealTotal, perda_salarial: perdaSalarial };

  if (_reciboType === 'selecao') {
    const home_team  = document.getElementById('recibo-home').value.trim();
    const away_team  = document.getElementById('recibo-away').value.trim();
    const time       = document.getElementById('recibo-time').value.trim();
    const my_role    = document.getElementById('recibo-role').value;
    const venue      = document.getElementById('recibo-venue').value.trim();
    const location   = document.getElementById('recibo-location').value.trim();
    const competition= document.getElementById('recibo-comp').value.trim();
    const premio     = parseFloat(document.getElementById('recibo-premio').value) || 0;
    if (!home_team || !away_team) { alert('Preenche as equipas.'); return; }
    row = { ...row, home_team, away_team, time, my_role, venue, location, competition, premio };
    row.total = premio + kmTotal + mealTotal + perdaSalarial;
  } else {
    row.description = document.getElementById('recibo-desc').value.trim();
    row.premio = 0;
    row.total  = kmTotal + mealTotal + perdaSalarial;
  }

  const btn = document.getElementById('recibo-save-btn');
  const savingLabel = _editingReciboId ? '💾 Guardar alterações' : '💾 Guardar';
  btn.textContent = 'A guardar...';
  btn.disabled = true;

  const { error } = _editingReciboId
    ? await db.from('outros_recibos').update(row).eq('id', _editingReciboId)
    : await db.from('outros_recibos').insert(row);

  btn.textContent = savingLabel;
  btn.disabled = false;

  if (error) { alert('Erro ao guardar: ' + error.message); return; }
  _editingReciboId = null;
  document.getElementById('recibo-overlay').classList.remove('open');
  renderRecibos();
}

async function renderRecibos() {
  const el = document.getElementById('recibos-content');
  const { data, error } = await db.from('outros_recibos').select('*').order('date', { ascending: false });
  if (error || !data || data.length === 0) {
    _recibosCache = [];
    el.innerHTML = '<p style="color:var(--muted);text-align:center;padding:40px 0;">Sem recibos registados.</p>';
    return;
  }

  _recibosCache = data;

  el.innerHTML = data.map(r => {
    const [d, m, y] = (r.date || '').split('/');
    const dayNum   = d || '?';
    const monthStr = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'][parseInt(m)-1] || '';
    const typeLabel = r.type === 'selecao' ? '🏅 Seleção' : (r.type === 'emd' ? '📋 EMD' : '🚗 ARA');
    const title    = r.type === 'selecao'
      ? `${r.home_team || '?'} vs ${r.away_team || '?'}`
      : (r.description || (r.type === 'emd' ? 'EMD' : 'ARA'));
    const sub      = r.type === 'selecao'
      ? `${r.competition || ''}${r.my_role ? ' · ' + r.my_role : ''}`
      : (r.type === 'emd' ? 'EMD' : 'ARA');
    const kmBadge  = r.km > 0 ? `<span style="color:var(--muted);font-size:11px;">· ${r.km} km</span>` : '';
    const mealBadge = r.meal_total > 0 ? `<span style="color:var(--muted);font-size:11px;">· Refeição ${fmt(r.meal_total)}</span>` : '';
    const perdaBadge = r.perda_salarial > 0 ? `<span style="color:var(--muted);font-size:11px;">· Perda Sal. ${fmt(r.perda_salarial)}</span>` : '';
    return `
      <div class="nomeacao-item" style="display:flex;align-items:center;gap:12px;" onclick="openEditRecibo(event,${r.id})">
        <div class="date-col">
          <div class="day">${dayNum}</div>
          <div class="month">${monthStr}</div>
        </div>
        <div class="info-col" style="flex:1;min-width:0;">
          <div class="teams-row">${title}</div>
          <div class="meta-row" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <span class="badge badge-lp" style="font-size:10px;">${typeLabel}</span>
            ${sub ? `<span style="color:var(--muted);font-size:11px;">${sub}</span>` : ''}
            ${kmBadge}
            ${mealBadge}
            ${perdaBadge}
            <button onclick="markReciboPago(event,${r.id},${!r.paid})" style="background:${r.paid ? 'rgba(34,197,94,.15)' : 'rgba(100,100,100,.15)'};color:${r.paid ? '#22c55e' : '#8892b0'};border:1px solid ${r.paid ? 'rgba(34,197,94,.3)' : 'rgba(136,146,176,.3)'};padding:2px 8px;border-radius:4px;font-size:10px;font-weight:700;cursor:pointer;">${r.paid ? '✓ Pago' : '○ Pago'}</button>
          </div>
        </div>
        <div class="amount-col">
          <div class="total">${fmt(r.total || 0)}</div>
        </div>
        <button class="del-btn" onclick="openEditRecibo(event,${r.id})" title="Editar">✎</button>
        <button class="del-btn" onclick="deleteRecibo(event,${r.id})">✕</button>
      </div>`;
  }).join('');
}

async function markReciboPago(e, id, value) {
  e.stopPropagation();
  const { error } = await db.from('outros_recibos').update({ paid: value }).eq('id', id);
  if (error) { alert('Erro: ' + error.message); return; }
  renderRecibos();
}

async function deleteRecibo(e, id) {
  e.stopPropagation();
  if (!confirm('Eliminar este recibo?')) return;
  await db.from('outros_recibos').delete().eq('id', id);
  renderRecibos();
}

// ──────────────────────────────────────────────
// CLASSIFICAÇÃO (categoria C2)
// ──────────────────────────────────────────────
let _classJogosCache = [];
let _classEscritasCache = [];
let _classFisicasCache = [];
let _classConfigCache = { season: null, bf: 0 };
let _editingClassJogoId = null;
let _editingClassEscritaId = null;
let _editingClassFisicaId = null;
let _classConfigSaveTimer = null;
let _colegasCache = [];
let _editingColegaId = null;
let _currentColegaId = null;
let _viewingColegaId = null;

function colegaNome(id) {
  return (_colegasCache.find(c => c.id === id) || {}).nome || '';
}

function parseNivel(str) {
  if (!str) return null;
  const parts = String(str).trim().split('-');
  if (parts.length < 2) return null;
  const major = parseFloat(parts[0].replace(',', '.'));
  const minor = parseInt(parts[1]);
  if (isNaN(major) || isNaN(minor)) return null;
  return [major, minor];
}

function compareNivel(a, b) {
  if (!a || !b) return 0;
  if (a[0] !== b[0]) return a[0] - b[0];
  return a[1] - b[1];
}

function scoreResistC2(str) {
  const nv = parseNivel(str);
  if (!nv) return { score: null, apto: false, label: '—' };
  const cmp = lvl => compareNivel(nv, parseNivel(lvl));
  if (cmp('17.0-3') >= 0) return { score: 10, apto: true, label: '10' };
  if (cmp('16.5-1') >= 0 && cmp('17.0-2') <= 0) return { score: 8, apto: true, label: '8' };
  if (cmp('16.0-1') >= 0 && cmp('16.0-6') <= 0) return { score: 6, apto: true, label: '6' };
  return { score: 0, apto: false, label: 'Não Apto' };
}

function scoreVelC2(t) {
  if (t == null || isNaN(t)) return { score: null, apto: false, label: '—' };
  if (t <= 3.05) return { score: 10, apto: true, label: '10' };
  if (t <= 3.20) return { score: 8, apto: true, label: '8' };
  if (t <= 3.35) return { score: 6, apto: true, label: '6' };
  return { score: 0, apto: false, label: 'Não Apto' };
}

function scoreAgilC2(t) {
  if (t == null || isNaN(t)) return { score: null, apto: false, label: '—' };
  if (t <= 9.50) return { score: 10, apto: true, label: '10' };
  if (t <= 9.75) return { score: 8, apto: true, label: '8' };
  if (t <= 10.00) return { score: 6, apto: true, label: '6' };
  return { score: 0, apto: false, label: 'Não Apto' };
}

function computeFisicaResult(r) {
  const v   = scoreVelC2(parseFloat(r.vel));
  const a   = scoreAgilC2(parseFloat(r.agil));
  const res = scoreResistC2(r.resist);
  const apto = v.apto && a.apto && res.apto;
  const pfi  = apto ? (v.score + a.score + res.score) / 3 : null;
  return { v, a, res, apto, pfi };
}

function computePF(AD, PE, PFisica, BF) {
  const BN = 0.20 + (BF || 0);
  return (AD || 0) * 0.850 + (PE || 0) * 0.065 + (PFisica || 0) * 0.085 + BN;
}

let _classSub = 'minha';
function showClassSub(sub) {
  _classSub = sub;
  document.getElementById('class-pane-minha').style.display   = sub === 'minha'   ? '' : 'none';
  document.getElementById('class-pane-ranking').style.display = sub === 'ranking' ? '' : 'none';
  document.getElementById('class-sub-minha').className   = 'period-mode-btn' + (sub === 'minha'   ? ' active' : '');
  document.getElementById('class-sub-ranking').className = 'period-mode-btn' + (sub === 'ranking' ? ' active' : '');
  if (sub === 'ranking') {
    if (_viewingColegaId) renderColegaDetailContent(_viewingColegaId);
    else renderRankingContent();
  }
}

async function renderClass() {
  const [jogosRes, escritasRes, fisicasRes, colegasRes] = await Promise.all([
    db.from('classificacao_jogos').select('*').order('date', { ascending: false }),
    db.from('classificacao_escritas').select('*').order('date', { ascending: false }),
    db.from('classificacao_fisicas').select('*').order('date', { ascending: false }),
    db.from('classificacao_colegas').select('*').order('nome', { ascending: true }),
  ]);
  if (!jogosRes.error && jogosRes.data) _classJogosCache = jogosRes.data;
  if (!escritasRes.error && escritasRes.data) _classEscritasCache = escritasRes.data;
  if (!fisicasRes.error && fisicasRes.data) _classFisicasCache = fisicasRes.data;
  if (!colegasRes.error && colegasRes.data) _colegasCache = colegasRes.data;

  forceEpocaMode();
  await loadClassConfig();
  buildPeriodSelector('period-selector-class', true);
  renderClassContent();
  if (_classSub === 'ranking') {
    if (_viewingColegaId) renderColegaDetailContent(_viewingColegaId);
    else renderRankingContent();
  }
}

function activeClassSeason() {
  return _periodMode.type === 'epoca' ? _periodMode.value : getCurrentSeason();
}

async function loadClassConfig() {
  const season = activeClassSeason();
  const { data } = await db.from('classificacao_config').select('*').eq('season', season).maybeSingle();
  _classConfigCache = data || { season, bf: 0 };
  document.getElementById('cfg-bf').value = _classConfigCache.bf || 0;
  document.getElementById('cfg-save-status').textContent = '';
}

function saveClassConfigDebounced() {
  clearTimeout(_classConfigSaveTimer);
  document.getElementById('cfg-save-status').textContent = 'A guardar...';
  _classConfigSaveTimer = setTimeout(saveClassConfig, 600);
}

async function saveClassConfig() {
  const season = activeClassSeason();
  const row = {
    season,
    bf: parseFloat(document.getElementById('cfg-bf').value) || 0,
  };
  const { error } = await db.from('classificacao_config').upsert(row, { onConflict: 'season' });
  _classConfigCache = row;
  document.getElementById('cfg-save-status').textContent = error ? 'Erro ao guardar.' : 'Guardado ✓';
}

// ── AD (jogos) ──
function openAddClassJogo(colegaId) {
  _editingClassJogoId = null;
  _currentColegaId = colegaId || null;
  document.getElementById('class-jogo-date').value = '';
  document.getElementById('class-jogo-nota').value = '';
  document.getElementById('class-jogo-observador').value = '';
  document.getElementById('class-jogo-desc').value = '';
  document.getElementById('class-jogo-modal-title').textContent = _currentColegaId ? `Nova Avaliação — ${colegaNome(_currentColegaId)}` : 'Nova Avaliação de Jogo';
  document.getElementById('class-jogo-save-btn').textContent = '💾 Guardar';
  document.getElementById('class-jogo-overlay').classList.add('open');
}

function openEditClassJogo(e, id) {
  e.stopPropagation();
  const r = _classJogosCache.find(x => x.id === id);
  if (!r) return;
  _editingClassJogoId = id;
  _currentColegaId = r.colega_id || null;
  document.getElementById('class-jogo-date').value = r.date || '';
  document.getElementById('class-jogo-nota').value = r.nota ?? '';
  document.getElementById('class-jogo-observador').value = r.observador || '';
  document.getElementById('class-jogo-desc').value = r.descricao || '';
  document.getElementById('class-jogo-modal-title').textContent = _currentColegaId ? `Editar Avaliação — ${colegaNome(_currentColegaId)}` : 'Editar Avaliação de Jogo';
  document.getElementById('class-jogo-save-btn').textContent = '💾 Guardar alterações';
  document.getElementById('class-jogo-overlay').classList.add('open');
}

async function saveClassJogo() {
  const date = document.getElementById('class-jogo-date').value.trim();
  const nota = parseFloat(document.getElementById('class-jogo-nota').value);
  if (!date || isNaN(nota)) { alert('Preenche a data e a nota.'); return; }
  const row = {
    date,
    nota,
    observador: document.getElementById('class-jogo-observador').value.trim(),
    descricao: document.getElementById('class-jogo-desc').value.trim(),
    colega_id: _currentColegaId,
  };
  const btn = document.getElementById('class-jogo-save-btn');
  btn.disabled = true;
  const { error } = _editingClassJogoId
    ? await db.from('classificacao_jogos').update(row).eq('id', _editingClassJogoId)
    : await db.from('classificacao_jogos').insert([row]);
  btn.disabled = false;
  if (error) { alert('Erro ao guardar: ' + error.message); return; }
  _editingClassJogoId = null;
  document.getElementById('class-jogo-overlay').classList.remove('open');
  renderClass();
}

async function deleteClassJogo(e, id) {
  e.stopPropagation();
  if (!confirm('Eliminar esta avaliação?')) return;
  await db.from('classificacao_jogos').delete().eq('id', id);
  renderClass();
}

// ── PE (provas escritas) ──
function openAddClassEscrita(colegaId) {
  _editingClassEscritaId = null;
  _currentColegaId = colegaId || null;
  document.getElementById('class-escrita-date').value = '';
  document.getElementById('class-escrita-nota').value = '';
  document.getElementById('class-escrita-modal-title').textContent = _currentColegaId ? `Nova Prova Escrita — ${colegaNome(_currentColegaId)}` : 'Nova Prova Escrita';
  document.getElementById('class-escrita-save-btn').textContent = '💾 Guardar';
  document.getElementById('class-escrita-overlay').classList.add('open');
}

function openEditClassEscrita(e, id) {
  e.stopPropagation();
  const r = _classEscritasCache.find(x => x.id === id);
  if (!r) return;
  _editingClassEscritaId = id;
  _currentColegaId = r.colega_id || null;
  document.getElementById('class-escrita-date').value = r.date || '';
  document.getElementById('class-escrita-nota').value = r.nota ?? '';
  document.getElementById('class-escrita-modal-title').textContent = _currentColegaId ? `Editar Prova Escrita — ${colegaNome(_currentColegaId)}` : 'Editar Prova Escrita';
  document.getElementById('class-escrita-save-btn').textContent = '💾 Guardar alterações';
  document.getElementById('class-escrita-overlay').classList.add('open');
}

async function saveClassEscrita() {
  const date = document.getElementById('class-escrita-date').value.trim();
  const nota = parseFloat(document.getElementById('class-escrita-nota').value);
  if (!date || isNaN(nota)) { alert('Preenche a data e a nota.'); return; }
  const row = { date, nota, colega_id: _currentColegaId };
  const btn = document.getElementById('class-escrita-save-btn');
  btn.disabled = true;
  const { error } = _editingClassEscritaId
    ? await db.from('classificacao_escritas').update(row).eq('id', _editingClassEscritaId)
    : await db.from('classificacao_escritas').insert([row]);
  btn.disabled = false;
  if (error) { alert('Erro ao guardar: ' + error.message); return; }
  _editingClassEscritaId = null;
  document.getElementById('class-escrita-overlay').classList.remove('open');
  renderClass();
}

async function deleteClassEscrita(e, id) {
  e.stopPropagation();
  if (!confirm('Eliminar esta prova?')) return;
  await db.from('classificacao_escritas').delete().eq('id', id);
  renderClass();
}

// ── PFisica (provas físicas) ──
function openAddClassFisica(colegaId) {
  _editingClassFisicaId = null;
  _currentColegaId = colegaId || null;
  document.getElementById('class-fisica-date').value = '';
  document.getElementById('class-fisica-vel').value = '';
  document.getElementById('class-fisica-agil').value = '';
  document.getElementById('class-fisica-resist').value = '';
  document.getElementById('class-fisica-modal-title').textContent = _currentColegaId ? `Nova Prova Física — ${colegaNome(_currentColegaId)}` : 'Nova Prova Física';
  document.getElementById('class-fisica-save-btn').textContent = '💾 Guardar';
  document.getElementById('class-fisica-overlay').classList.add('open');
  updateClassFisicaPreview();
}

function openEditClassFisica(e, id) {
  e.stopPropagation();
  const r = _classFisicasCache.find(x => x.id === id);
  if (!r) return;
  _editingClassFisicaId = id;
  _currentColegaId = r.colega_id || null;
  document.getElementById('class-fisica-date').value = r.date || '';
  document.getElementById('class-fisica-vel').value = r.vel ?? '';
  document.getElementById('class-fisica-agil').value = r.agil ?? '';
  document.getElementById('class-fisica-resist').value = r.resist || '';
  document.getElementById('class-fisica-modal-title').textContent = _currentColegaId ? `Editar Prova Física — ${colegaNome(_currentColegaId)}` : 'Editar Prova Física';
  document.getElementById('class-fisica-save-btn').textContent = '💾 Guardar alterações';
  document.getElementById('class-fisica-overlay').classList.add('open');
  updateClassFisicaPreview();
}

function updateClassFisicaPreview() {
  const vel    = parseFloat(document.getElementById('class-fisica-vel').value);
  const agil   = parseFloat(document.getElementById('class-fisica-agil').value);
  const resist = document.getElementById('class-fisica-resist').value;
  const r = computeFisicaResult({ vel, agil, resist });
  const lines = [
    `<div>Velocidade: ${r.v.label}</div>`,
    `<div>Agilidade: ${r.a.label}</div>`,
    `<div>Resistência: ${r.res.label}</div>`,
    `<div style="border-top:1px solid var(--border);margin-top:6px;padding-top:6px;font-weight:700;">${r.apto ? `Apto — PFi: ${r.pfi.toFixed(2)}` : 'Não Apto'}</div>`,
  ];
  document.getElementById('class-fisica-preview-lines').innerHTML = lines.join('');
}

async function saveClassFisica() {
  const date = document.getElementById('class-fisica-date').value.trim();
  if (!date) { alert('Preenche a data.'); return; }
  const row = {
    date,
    vel: parseFloat(document.getElementById('class-fisica-vel').value) || null,
    agil: parseFloat(document.getElementById('class-fisica-agil').value) || null,
    resist: document.getElementById('class-fisica-resist').value.trim(),
    colega_id: _currentColegaId,
  };
  const btn = document.getElementById('class-fisica-save-btn');
  btn.disabled = true;
  const { error } = _editingClassFisicaId
    ? await db.from('classificacao_fisicas').update(row).eq('id', _editingClassFisicaId)
    : await db.from('classificacao_fisicas').insert([row]);
  btn.disabled = false;
  if (error) { alert('Erro ao guardar: ' + error.message); return; }
  _editingClassFisicaId = null;
  document.getElementById('class-fisica-overlay').classList.remove('open');
  renderClass();
}

async function deleteClassFisica(e, id) {
  e.stopPropagation();
  if (!confirm('Eliminar esta prova física?')) return;
  await db.from('classificacao_fisicas').delete().eq('id', id);
  renderClass();
}

// ── Métricas e listas reutilizáveis (Eu + Colegas) ──
function computeClassMetrics(jogos, escritas, fisicas, bf) {
  const AD = jogos.length ? jogos.reduce((s, r) => s + (r.nota || 0), 0) / jogos.length : 0;
  const PE = escritas.length ? escritas.reduce((s, r) => s + (r.nota || 0), 0) / escritas.length : 0;
  const fisicasResults = fisicas.map(r => ({ r, res: computeFisicaResult(r) }));
  const aptos = fisicasResults.filter(x => x.res.apto);
  const PFisica = aptos.length ? aptos.reduce((s, x) => s + x.res.pfi, 0) / aptos.length : 0;
  const PF = computePF(AD, PE, PFisica, bf);
  return { AD, PE, PFisica, PF, jogos, escritas, fisicasResults, aptos };
}

function renderFinalCardHTML(m, showBF) {
  const BT = 0.20, BF = showBF ? (_classConfigCache.bf || 0) : 0, BN = BT + BF;
  return `
    <div class="stats-grid">
      <div class="big-stat">
        <div class="label">Pontuação Final</div>
        <div class="value">${m.PF.toFixed(4)}</div>
        <div class="sub">época ${activeClassSeason()}</div>
      </div>
      <div class="big-stat">
        <div class="label">AD</div>
        <div class="value" style="font-size:20px;">${m.AD.toFixed(2)}</div>
        <div class="sub">${m.jogos.length} jogo${m.jogos.length !== 1 ? 's' : ''} · × 0,850 = ${(m.AD*0.850).toFixed(4)}</div>
      </div>
      <div class="big-stat">
        <div class="label">PE</div>
        <div class="value" style="font-size:20px;">${m.PE.toFixed(2)}</div>
        <div class="sub">${m.escritas.length} prova${m.escritas.length !== 1 ? 's' : ''} · × 0,065 = ${(m.PE*0.065).toFixed(4)}</div>
      </div>
      <div class="big-stat">
        <div class="label">PFisica</div>
        <div class="value" style="font-size:20px;">${m.PFisica.toFixed(2)}</div>
        <div class="sub">${m.aptos.length}/${m.fisicas.length} apto · × 0,085 = ${(m.PFisica*0.085).toFixed(4)}</div>
      </div>
      <div class="big-stat">
        <div class="label">BN</div>
        <div class="value" style="font-size:20px;color:#22c55e;">+${BN.toFixed(2)}</div>
        <div class="sub">BT ${BT.toFixed(2)} (máxima)${showBF ? ` + BF ${BF.toFixed(2)}` : ''}</div>
      </div>
    </div>`;
}

function renderJogosListHTML(jogos) {
  return jogos.length === 0
    ? '<div class="empty-state"><div class="icon">📋</div><div>Sem avaliações registadas.</div></div>'
    : jogos.map(r => `
      <div class="nomeacao-item" onclick="openEditClassJogo(event,${r.id})">
        <div class="date-col">
          <div class="day">${(r.date||'').split('/')[0]||''}</div>
          <div class="month">${['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'][parseInt((r.date||'').split('/')[1])-1]||''}</div>
        </div>
        <div class="info-col">
          <div class="teams-row">${r.descricao || 'Jogo observado'}</div>
          ${r.observador ? `<div class="meta-row">👤 ${r.observador}</div>` : ''}
        </div>
        <div class="amount-col"><div class="total">${(r.nota||0).toFixed(2)}</div></div>
        <button class="del-btn" onclick="openEditClassJogo(event,${r.id})" title="Editar">✎</button>
        <button class="del-btn" onclick="deleteClassJogo(event,${r.id})">✕</button>
      </div>`).join('');
}

function renderEscritasListHTML(escritas) {
  return escritas.length === 0
    ? '<div class="empty-state"><div class="icon">📝</div><div>Sem provas escritas registadas.</div></div>'
    : escritas.map(r => `
      <div class="nomeacao-item" onclick="openEditClassEscrita(event,${r.id})">
        <div class="date-col">
          <div class="day">${(r.date||'').split('/')[0]||''}</div>
          <div class="month">${['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'][parseInt((r.date||'').split('/')[1])-1]||''}</div>
        </div>
        <div class="info-col">
          <div class="teams-row">Prova Escrita</div>
          <div class="meta-row">${(r.nota||0) >= 7 ? '<span class="done-badge">Apto</span>' : '<span class="pending-badge">Não Apto</span>'}</div>
        </div>
        <div class="amount-col"><div class="total">${(r.nota||0).toFixed(2)}</div></div>
        <button class="del-btn" onclick="openEditClassEscrita(event,${r.id})" title="Editar">✎</button>
        <button class="del-btn" onclick="deleteClassEscrita(event,${r.id})">✕</button>
      </div>`).join('');
}

function renderFisicasListHTML(fisicasResults) {
  return fisicasResults.length === 0
    ? '<div class="empty-state"><div class="icon">🏃</div><div>Sem provas físicas registadas.</div></div>'
    : fisicasResults.map(({ r, res }) => `
      <div class="nomeacao-item" onclick="openEditClassFisica(event,${r.id})">
        <div class="date-col">
          <div class="day">${(r.date||'').split('/')[0]||''}</div>
          <div class="month">${['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'][parseInt((r.date||'').split('/')[1])-1]||''}</div>
        </div>
        <div class="info-col">
          <div class="teams-row">Vel ${r.vel ?? '?'}" · Agil ${r.agil ?? '?'}" · Resist ${r.resist || '?'}</div>
          <div class="meta-row">${res.apto ? '<span class="done-badge">Apto</span>' : '<span class="pending-badge">Não Apto</span>'}</div>
        </div>
        <div class="amount-col"><div class="total">${res.apto ? res.pfi.toFixed(2) : '—'}</div></div>
        <button class="del-btn" onclick="openEditClassFisica(event,${r.id})" title="Editar">✎</button>
        <button class="del-btn" onclick="deleteClassFisica(event,${r.id})">✕</button>
      </div>`).join('');
}

// ── Render "A Minha Classificação" ──
function renderClassContent() {
  const jogos    = filterByPeriod(_classJogosCache.filter(r => !r.colega_id));
  const escritas = filterByPeriod(_classEscritasCache.filter(r => !r.colega_id));
  const fisicas  = filterByPeriod(_classFisicasCache.filter(r => !r.colega_id));

  const m = computeClassMetrics(jogos, escritas, fisicas, _classConfigCache.bf || 0);
  m.fisicas = fisicas;

  document.getElementById('class-final-card').innerHTML = renderFinalCardHTML(m, true);
  document.getElementById('class-jogos-content').innerHTML = renderJogosListHTML(jogos);
  document.getElementById('class-escritas-content').innerHTML = renderEscritasListHTML(escritas);
  document.getElementById('class-fisicas-content').innerHTML = renderFisicasListHTML(m.fisicasResults);
}

// ── Render detalhe de colega ──
function renderColegaDetailContent(colegaId) {
  const c = _colegasCache.find(x => x.id === colegaId);
  document.getElementById('colega-detail-name').textContent = c ? c.nome : 'Colega';

  const jogos    = filterByPeriod(_classJogosCache.filter(r => r.colega_id === colegaId));
  const escritas = filterByPeriod(_classEscritasCache.filter(r => r.colega_id === colegaId));
  const fisicas  = filterByPeriod(_classFisicasCache.filter(r => r.colega_id === colegaId));

  const m = computeClassMetrics(jogos, escritas, fisicas, 0);
  m.fisicas = fisicas;

  document.getElementById('colega-detail-final-card').innerHTML = renderFinalCardHTML(m, false);
  document.getElementById('colega-jogos-content').innerHTML = renderJogosListHTML(jogos);
  document.getElementById('colega-escritas-content').innerHTML = renderEscritasListHTML(escritas);
  document.getElementById('colega-fisicas-content').innerHTML = renderFisicasListHTML(m.fisicasResults);
}

// ── Colegas (Ranking) ──
function openAddColega() {
  _editingColegaId = null;
  document.getElementById('colega-nome').value = '';
  document.getElementById('colega-overlay').classList.add('open');
}

function openEditColegaNome(e, id) {
  e.stopPropagation();
  const c = _colegasCache.find(x => x.id === id);
  if (!c) return;
  _editingColegaId = id;
  document.getElementById('colega-nome').value = c.nome || '';
  document.getElementById('colega-overlay').classList.add('open');
}

async function saveColega() {
  const nome = document.getElementById('colega-nome').value.trim();
  if (!nome) { alert('Preenche o nome.'); return; }
  const btn = document.getElementById('colega-save-btn');
  btn.disabled = true;
  const { error } = _editingColegaId
    ? await db.from('classificacao_colegas').update({ nome }).eq('id', _editingColegaId)
    : await db.from('classificacao_colegas').insert([{ nome }]);
  btn.disabled = false;
  if (error) { alert('Erro ao guardar: ' + error.message); return; }
  _editingColegaId = null;
  document.getElementById('colega-overlay').classList.remove('open');
  renderClass();
}

async function deleteColega(e, id) {
  e.stopPropagation();
  if (!confirm('Eliminar este colega e todo o seu histórico?')) return;
  await db.from('classificacao_colegas').delete().eq('id', id);
  if (_viewingColegaId === id) closeColegaDetail();
  renderClass();
}

// ── Navegação para detalhe de colega ──
function openColegaDetail(id) {
  _viewingColegaId = id;
  document.getElementById('class-ranking-list-pane').style.display = 'none';
  document.getElementById('colega-detail-pane').style.display = '';
  renderColegaDetailContent(id);
}

function closeColegaDetail() {
  _viewingColegaId = null;
  document.getElementById('colega-detail-pane').style.display = 'none';
  document.getElementById('class-ranking-list-pane').style.display = '';
  renderRankingContent();
}

// ── Render Ranking ──
function computeTimelineForPerson(jogos, escritas, fisicas, bf) {
  const allDates = [...new Set([...jogos, ...escritas, ...fisicas].map(r => r.date).filter(Boolean))]
    .sort((a, b) => parseDate(a) - parseDate(b));
  return allDates.map(d => {
    const dd = parseDate(d);
    const cumJogos    = jogos.filter(r => parseDate(r.date) <= dd);
    const cumEscritas = escritas.filter(r => parseDate(r.date) <= dd);
    const cumFisicas  = fisicas.filter(r => parseDate(r.date) <= dd);
    const m = computeClassMetrics(cumJogos, cumEscritas, cumFisicas, bf);
    return { date: d, pf: m.PF };
  });
}

const PF_CHART_COLORS = ['#4f7fff', '#ef4444', '#22c55e', '#f59e0b', '#a855f7', '#ec4899', '#14b8a6'];
let _pfChart = null;

function renderPfEvolutionChart(entriesWithLists) {
  const canvas = document.getElementById('s-pf-chart');
  if (!canvas) return;

  const timelines = entriesWithLists.map(e => ({
    ...e,
    timeline: computeTimelineForPerson(e.jogos, e.escritas, e.fisicas, e.bf),
  })).filter(e => e.timeline.length > 0);

  if (_pfChart) { _pfChart.destroy(); _pfChart = null; }
  if (timelines.length === 0) return;

  const allDates = [...new Set(timelines.flatMap(e => e.timeline.map(t => t.date)))]
    .sort((a, b) => parseDate(a) - parseDate(b));

  const datasets = timelines.map((e, i) => {
    let last = null;
    const data = allDates.map(d => {
      const point = e.timeline.find(t => t.date === d);
      if (point) last = point.pf;
      return parseDate(d) < parseDate(e.timeline[0].date) ? null : last;
    });
    const color = e.isMe ? '#4f7fff' : PF_CHART_COLORS[(i + 1) % PF_CHART_COLORS.length];
    return {
      label: e.isMe ? 'Eu' : e.nome,
      data,
      borderColor: color,
      backgroundColor: color,
      borderWidth: e.isMe ? 3 : 2,
      spanGaps: false,
      tension: 0.2,
      pointRadius: 3,
    };
  });

  const ctx = canvas.getContext('2d');
  _pfChart = new Chart(ctx, {
    type: 'line',
    data: { labels: allDates, datasets },
    options: {
      plugins: { legend: { display: true, labels: { color: '#8892b0', boxWidth: 12 } } },
      scales: {
        x: { ticks: { color: '#8892b0' }, grid: { color: '#2e3250' } },
        y: { ticks: { color: '#8892b0' }, grid: { color: '#2e3250' } }
      }
    }
  });
}

function renderRankingContent() {
  // valor "Eu"
  const jogosMe    = filterByPeriod(_classJogosCache.filter(r => !r.colega_id));
  const escritasMe = filterByPeriod(_classEscritasCache.filter(r => !r.colega_id));
  const fisicasMe  = filterByPeriod(_classFisicasCache.filter(r => !r.colega_id));
  const mMe = computeClassMetrics(jogosMe, escritasMe, fisicasMe, _classConfigCache.bf || 0);

  const entries = [{ id: 'me', nome: 'Eu', pf: mMe.PF, isMe: true, jogos: jogosMe, escritas: escritasMe, fisicas: fisicasMe, bf: _classConfigCache.bf || 0 }];

  _colegasCache.forEach(c => {
    const jogos    = filterByPeriod(_classJogosCache.filter(r => r.colega_id === c.id));
    const escritas = filterByPeriod(_classEscritasCache.filter(r => r.colega_id === c.id));
    const fisicas  = filterByPeriod(_classFisicasCache.filter(r => r.colega_id === c.id));
    if (!jogos.length && !escritas.length && !fisicas.length) return;
    const m = computeClassMetrics(jogos, escritas, fisicas, 0);
    entries.push({ id: c.id, nome: c.nome, pf: m.PF, isMe: false, jogos, escritas, fisicas, bf: 0 });
  });

  renderPfEvolutionChart(entries);

  entries.sort((a, b) => b.pf - a.pf);

  const tableRows = entries.map((e, idx) => {
    const deltaTop  = idx === 0 ? 0 : entries[0].pf - e.pf;
    const deltaPrev = idx === 0 ? 0 : entries[idx-1].pf - e.pf;
    return `
      <div class="nomeacao-item" style="${e.isMe ? 'border-color:var(--accent);' : 'cursor:pointer;'}" ${e.isMe ? '' : `onclick="openColegaDetail(${e.id})"`}>
        <div class="date-col" style="min-width:40px;">
          <div class="day" style="font-size:18px;">${idx+1}º</div>
        </div>
        <div class="info-col">
          <div class="teams-row">${e.isMe ? '⭐ Eu' : e.nome}</div>
          ${idx > 0 ? `<div class="meta-row">-${deltaTop.toFixed(4)} do 1º · -${deltaPrev.toFixed(4)} do anterior</div>` : ''}
        </div>
        <div class="amount-col"><div class="total">${e.pf.toFixed(4)}</div></div>
      </div>`;
  }).join('');

  document.getElementById('class-ranking-table').innerHTML = tableRows || '<div class="empty-state"><div class="icon">🏆</div><div>Sem dados suficientes.</div></div>';

  // Lista de colegas
  const cont = document.getElementById('class-colegas-content');
  cont.innerHTML = _colegasCache.length === 0
    ? '<div class="empty-state"><div class="icon">👥</div><div>Sem colegas adicionados.</div></div>'
    : _colegasCache.map(c => `
      <div class="nomeacao-item" onclick="openColegaDetail(${c.id})">
        <div class="info-col">
          <div class="teams-row">${c.nome}</div>
        </div>
        <button class="del-btn" onclick="openEditColegaNome(event,${c.id})" title="Editar nome">✎</button>
        <button class="del-btn" onclick="deleteColega(event,${c.id})">✕</button>
      </div>`).join('');
}

// ──────────────────────────────────────────────
// AFB
// ──────────────────────────────────────────────
let _afbCache = [];

async function renderAfb() {
  const cont = document.getElementById('afb-content');
  cont.innerHTML = '<div style="text-align:center;padding:40px;color:var(--muted);">A carregar...</div>';

  const { data: list, error } = await db
    .from('nomeacoes')
    .select('*')
    .eq('source', 'afb')
    .order('created_at', { ascending: false });

  if (error || !list) {
    cont.innerHTML = '<div style="text-align:center;padding:40px;color:var(--red);">Erro ao carregar.</div>';
    return;
  }

  _afbCache = list;

  const today = new Date();
  const afbTotal    = list.reduce((s,n) => s + (n.total||0), 0);
  const afbUpcoming = list.filter(n => parseDate(n.date) >= today).length;
  const afbPast     = list.filter(n => parseDate(n.date) < today).length;
  document.getElementById('afb-stats-row').innerHTML = `
    <div class="stat-card">
      <div class="stat-label">Total Nomeações</div>
      <div class="stat-value">${list.length}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">A realizar</div>
      <div class="stat-value">${afbUpcoming}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Realizados</div>
      <div class="stat-value">${afbPast}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Total do período</div>
      <div class="stat-value" style="font-size:18px;">${fmt(afbTotal)}</div>
    </div>`;

  if (list.length === 0) {
    cont.innerHTML = '<div class="empty-state"><div class="icon">🏟️</div><div>Sem nomeações AFB.</div></div>';
    return;
  }

  const monthNames = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
  const monthShort = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  const groups = {};
  list.forEach(n => {
    const parts = (n.date || '').split('/');
    const key = (parts[2] || '?') + '-' + (parts[1] || '?');
    if (!groups[key]) groups[key] = [];
    groups[key].push(n);
  });

  cont.innerHTML = Object.keys(groups).sort((a,b) => b.localeCompare(a)).map(key => {
    const [year, month] = key.split('-');
    const monthLabel = (monthNames[parseInt(month)-1] || '') + ' ' + year;
    const monthTotal = groups[key].reduce((s,n) => s + (n.total||0), 0);
    const items = groups[key].map(n => {
      const isPast = parseDate(n.date) < today;
      const dayNum = (n.date||'').split('/')[0];
      const monthStr = monthShort[parseInt((n.date||'').split('/')[1])-1] || '';
      return `
        <div class="nomeacao-item" onclick="openModal(${n.id})">
          <div class="date-col">
            <div class="day">${dayNum}</div>
            <div class="month">${monthStr}</div>
            <div class="time">${n.time||''}</div>
          </div>
          <div class="info-col">
            <div class="teams-row">${n.home_team} <span style="color:var(--muted);font-weight:400">vs</span> ${n.away_team}</div>
            <div class="meta-row">
              <span class="badge badge-lp" style="font-size:10px;background:rgba(79,127,255,.15);color:#4f7fff;">${n.competition}</span>
              &nbsp;<span style="color:var(--muted);font-size:11px;">${n.venue} · ${n.location}</span>
              ${n.km > 0 ? `&nbsp;<span style="color:var(--muted);font-size:11px;">· ${n.km} km</span>` : ''}
              &nbsp;<button onclick="markNomeacaoPago(event,${n.id},${!n.paid},'afb')" style="background:${n.paid ? 'rgba(34,197,94,.15)' : 'rgba(100,100,100,.15)'};color:${n.paid ? '#22c55e' : '#8892b0'};border:1px solid ${n.paid ? 'rgba(34,197,94,.3)' : 'rgba(136,146,176,.3)'};padding:2px 8px;border-radius:4px;font-size:10px;font-weight:700;cursor:pointer;">${n.paid ? '✓ Pago' : '○ Pago'}</button>
            </div>
          </div>
          <div class="amount-col">
            <div class="total">${fmt(n.total||0)}</div>
            <div class="comp" style="margin-top:4px;">${isPast ? '<span class="done-badge">Realizado</span>' : '<span class="pending-badge">Pendente</span>'}</div>
          </div>
          <button class="del-btn" onclick="deleteNomeacao(event,${n.id})">✕</button>
        </div>`;
    }).join('');

    return `
      <div class="month-group" id="afb-mg-${key}">
        <div class="month-label" onclick="document.getElementById('afb-mg-${key}').classList.toggle('collapsed')">
          <span>${monthLabel}<span class="month-chevron">▼</span></span>
          <span class="month-total">${fmt(monthTotal)}</span>
        </div>
        <div class="month-items">${items}</div>
      </div>`;
  }).join('');
}

// ──────────────────────────────────────────────
// CONFIGURAÇÕES
// ──────────────────────────────────────────────
function openSettings() {
  renderFeesTable('fpf');
  renderFeesTable('afb');
  document.getElementById('cfg-km-rate').value = KM_RATE;
  document.getElementById('cfg-meal').value = MEAL;
  document.getElementById('cfg-meal-threshold').value = MEAL_KM_THRESHOLD;
  document.getElementById('cfg-perda').value = PERDA_SALARIAL;
  showCfgTab('premios');
  document.getElementById('settings-overlay').classList.add('open');
}

function closeSettings() {
  document.getElementById('settings-overlay').classList.remove('open');
}

function showCfgTab(tab) {
  document.getElementById('cfg-pane-premios').style.display = tab === 'premios' ? '' : 'none';
  document.getElementById('cfg-pane-geral').style.display   = tab === 'geral'   ? '' : 'none';
  document.getElementById('cfg-tab-premios').className = 'period-mode-btn' + (tab === 'premios' ? ' active' : '');
  document.getElementById('cfg-tab-geral').className   = 'period-mode-btn' + (tab === 'geral'   ? ' active' : '');
}

function renderFeesTable(source) {
  const feesObj = source === 'fpf' ? FEES : AFB_FEES;
  const roles = ['1A', '2A', '3A', '4A', 'CRON'];
  const tbody = document.getElementById('fees-body-' + source);

  if (Object.keys(feesObj).length === 0 && source === 'afb') {
    tbody.innerHTML = '<tr><td colspan="6" style="padding:16px;text-align:center;color:var(--muted);font-size:12px;">Sem competições AFB configuradas.</td></tr>';
    return;
  }

  const cellStyle = 'padding:4px 4px;text-align:center;';
  const inputStyle = 'width:52px;background:var(--surface2);border:1px solid var(--border);border-radius:6px;color:var(--text);padding:4px 6px;font-size:13px;text-align:center;outline:none;font-family:Consolas,monospace;';

  tbody.innerHTML = Object.entries(feesObj).map(([comp, vals]) => `
    <tr style="border-bottom:1px solid var(--border)20;">
      <td style="padding:6px 8px;font-size:12px;font-weight:600;">${comp}</td>
      ${roles.map(r => `<td style="${cellStyle}">
        <input type="number" min="0" step="0.5"
          data-source="${source}" data-comp="${comp}" data-role="${r}"
          value="${vals[r] ?? 0}" style="${inputStyle}"
          onfocus="this.style.borderColor='var(--accent)'"
          onblur="this.style.borderColor='var(--border)'">
      </td>`).join('')}
    </tr>`).join('');
}

function saveFeesConfig() {
  // Lê todos os inputs e atualiza os objetos FEES / AFB_FEES em memória
  document.querySelectorAll('#cfg-pane-premios input[data-comp]').forEach(inp => {
    const { source, comp, role } = inp.dataset;
    const val = parseFloat(inp.value) || 0;
    if (source === 'fpf') { if (FEES[comp]) FEES[comp][role] = val; }
    else                  { if (AFB_FEES[comp]) AFB_FEES[comp][role] = val; }
  });
  // Persiste no localStorage
  localStorage.setItem('fees_fpf', JSON.stringify(FEES));
  localStorage.setItem('fees_afb', JSON.stringify(AFB_FEES));
  closeSettings();
  alert('✓ Prémios atualizados. Aplicados a partir do próximo jogo guardado.');
}

function saveGeneralConfig() {
  // Atualiza as constantes globais — hack necessário pois são const
  window.KM_RATE           = parseFloat(document.getElementById('cfg-km-rate').value) || KM_RATE;
  window.MEAL              = parseFloat(document.getElementById('cfg-meal').value) || MEAL;
  window.MEAL_KM_THRESHOLD = parseInt(document.getElementById('cfg-meal-threshold').value) || MEAL_KM_THRESHOLD;
  window.PERDA_SALARIAL    = parseFloat(document.getElementById('cfg-perda').value) || PERDA_SALARIAL;
  localStorage.setItem('cfg_general', JSON.stringify({ KM_RATE, MEAL, MEAL_KM_THRESHOLD, PERDA_SALARIAL }));
  closeSettings();
}

// Carrega configurações guardadas ao iniciar
(function loadSavedConfig() {
  try {
    const g = JSON.parse(localStorage.getItem('cfg_general') || 'null');
    if (g) {
      if (g.KM_RATE)           window.KM_RATE           = g.KM_RATE;
      if (g.MEAL)              window.MEAL              = g.MEAL;
      if (g.MEAL_KM_THRESHOLD) window.MEAL_KM_THRESHOLD = g.MEAL_KM_THRESHOLD;
      if (g.PERDA_SALARIAL)    window.PERDA_SALARIAL    = g.PERDA_SALARIAL;
    }
    const fFpf = JSON.parse(localStorage.getItem('fees_fpf') || 'null');
    if (fFpf) Object.assign(FEES, fFpf);
    const fAfb = JSON.parse(localStorage.getItem('fees_afb') || 'null');
    if (fAfb) Object.assign(AFB_FEES, fAfb);
  } catch(e) {}
})();

// ──────────────────────────────────────────────
// SERVICE WORKER
// ──────────────────────────────────────────────
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(err => console.warn('SW:', err));
  });
}

renderInicio();

window.addEventListener('online',  () => { renderLista(); });
window.addEventListener('offline', () => {
  document.getElementById('offline-banner').classList.add('show');
});
