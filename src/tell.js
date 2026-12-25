// what may be said back about something the caller or a page gave. a line that was turned down may hold a password that slipped into the
// wrong place, so it is named by where it stood and why it was turned down, and never by what it said

// somebody's signed-in session, written into the address
// an invitation opens a page to whoever has it. "invite=1" and "invite=yes" only say that there is something of the kind
const INVITED = '(?:[\\w.-]*[_.-])?(?:invite|invitation|pozvanka|einladung|invitacion)(?:[_.-]?(?:code|key|id|token|hash))?(?==(?!(?:\\d|true|false|yes|no|on|off|new|open)(?:[&#;\\s]|$)))';
// "auth=basic" and "otp=1" name a way of signing in, "auth=4f8a..." is one
const PROOF = '(?:[\\w.-]*[_.-])?(?:auth(?:[_.-]?(?:code|key|hash))?|(?:access|log-?in|sign-?in|security|verification|activation|unlock|pairing|recovery|backup|reset|magic|entry)[_.-]?(?:code|key|pin|hash|link)|t?otp|passcode|passkey|one[_-]?time[_-]?(?:code|password))(?==(?!(?:\\d|true|false|yes|no|on|off|none|any|all|new|basic|digest|bearer|oauth2?|oidc|saml|sso|ldap|jwt|api|key|token|user|guest|login|logout|required|optional|email|sms|app|totp|password)(?:[&#;\\s]|$)))';
const KEY = '(?:(?:j|php|asp(?:\\.net)?_?)?sess(?:ion)?(?:[_-]?(?:id|key|token))?|sid|cookies?|(?:access|auth|id|refresh|bearer|session)[_-]?token|jwt|cftoken|cfid|(?!(?:next|prev|previous|page|continuation|cursor|sync|start|resume)[\\w.-]*=)(?:[\\w.-]*[_.-])?(?:token|api[_-]?key|secret|password|passwd|pwd|authorization|credentials?|(?:access|private|secret|client)[_-]?key|signature|hmac)|key|' + INVITED + '|' + PROOF + ')';
// a server reads k%65y as key, so a name is looked at as the server will read it
const PAIRS = /([;?&#])([^=&;#\s]*%[\da-f]{2}[^=&;#\s]*)=/gi, read_ = n => { try { return decodeURIComponent(n); } catch { return n; } }, HELD = new RegExp(`[;?&#]${KEY}=.`, 'i');
export const SESSION = { test: s => HELD.test(s) || HELD.test(String(s).replace(PAIRS, (_, a, n) => `${a}${read_(n)}=`)) };
const VALUE = new RegExp(`([;?&#]${KEY}=)[^&#;\\s]+`, 'gi'), LOGIN = /([a-z][a-z\d+.-]*:\/{2,3})[^\s/?#]*@/gi;
// "door_code=...", "lockerPin=...": what comes before "code" is anything at all, so not the private ones are listed but the public ones, for
// a country, a product or a page. it is only left out of what is printed and kept from being opened by itself. a short value is a public
// one as well, and "code=" alone says nothing. whoever gives such an address is not turned away
const PUBLIC = /^(?:country|nation|region|area|state|province|county|city|town|district|post|postal|zip|geo|location|loc|place|airport|station|stop|port|iata|icao|iso|dial|dialling|dialing|calling|phone|tel|mcc|mnc|language|lang|locale|currency|time|timezone|zone|product|prod|item|sku|article|art|part|model|variant|style|size|colou?r|material|fabric|brand|vendor|manufacturer|supplier|stock|catalog(?:ue)?|cat|category|bar|qr|ean|upc|gtin|isbn|issn|hs|tariff|tax|vat|naics|nace|sic|icd|cpt|atc|course|subject|class|module|lesson|exam|programme?|school|faculty|dept|department|unit|section|topic|tag|group|team|league|event|show|film|movie|room|building|floor|store|shop|branch|site|market|route|line|train|flight|trip|tour|fare|rate|plan|error|err|status|response|http|exit|reason|result|return|source|src|campaign|promo|promotion|offer|discount|coupon|affiliate|referrer|utm|media|format|file|doc|document|form|page|chapter|issue|edition|version|build|release|char|key|scan|colour|weather|sort|order|primary|foreign|partition|row|column|cache|map|grid|search|public|config|translation|i18n|next|prev|previous|start|end|cursor|continuation|short|shortcut|hot|answer|example|sample|demo|job|occupation|industry|test|gen|pseudo|byte|op|en|de|un|uni|trans|morse|legal|penal|building|dress)$/i;
const priv = (name, value) => { const p = String(name).replace(/(\p{Ll})(\p{Lu})/gu, '$1_$2').split(/[^\p{L}\p{N}]+/u).filter(Boolean), w = p.pop() || '', m = /^(.*?)(code|pin|passphrase|combination)$/i.exec(w); if (!m || String(value).length < 4) return false; if (m[1] && !/^code$/i.test(m[2])) return false; const before = m[1] || p.at(-1) || ''; return before ? !PUBLIC.test(before) && !/^\d+$/.test(before) : /^passphrase$/i.test(m[2]); };
// an address to print: everything but a login or a session in it
export const shown = address => typeof address === 'string' ? address.replace(LOGIN, '$1').replace(VALUE, '$1[left out]').replace(/([;?&#])([^=&;#\s]*%[\da-f]{2}[^=&;#\s]*)=([^&#;\s]+)/gi, (all, a, n) => HELD.test(`${a}${read_(n)}=x`) ? `${a}${n}=[left out]` : all).replace(/([;?&#])([^=&;#\s]+)=([^&#;\s]+)/g, (all, a, n, v) => v !== '[left' && !v.startsWith('[left') && priv(read_(n), read_(v)) ? `${a}${n}=[left out]` : all) : address;
// an address that is only led to and carries what may be somebody's key: it is not opened by itself, and not printed whole. a country or a
// product may have a short code, so that word counts only when what follows is long enough to be one
const KEYED = /^(?:.*[_.-])?(?:token|key|api_?key|auth|authorization|secret|password|passwd|pwd|pass|session|sess|sid|jwt|ticket|otp|credential|credentials|user_?key|access_?key)$/i;
export const keyed = address => { let u; try { u = new URL(address); } catch { return false; } return !!(u.username || u.password) || shown(u.href) !== u.href || [...u.searchParams].some(([k, v]) => v && (KEYED.test(k) || /^(?:.*[_-])?(?:code|sig|signature|hash|hmac)$/i.test(k) && v.length > 5)); };
// a name to print: a file of this machine. what looks like an address, a login or a key is none
export const named = (s, other = 'it') => typeof s === 'string' && s.length <= 300 && !/[\0-\x1f]|:\/|@|:[^\\/]*:|\b(?:pass(?:word|wd|phrase)|secret|token|api.?key)\b|\bkey\s*[=:]/i.test(s) ? s : other;
// an option nobody knows is told by its name, when it reads like one
export const optionIn = s => { const m = /^--?[a-z][a-z-]{0,24}(?==|$)/i.exec(s); return m ? `unknown option ${m[0]}` : 'something that begins with a dash and is no option'; };
// what in some words must not be sent, kept or said back: an address with a login in it, or with somebody's session. one check for every
// place words can come in. it knows how an address is written and nothing else: an e-mail address, "@ann" or "sid=" alone is neither
const SCHEME = '(?<![a-z\\d+.-])[a-z][a-z\\d+.-]{0,30}:[\\\\/]{1,3}', USER = new RegExp(`${SCHEME}[^\\s\\\\/?#@]+@[^\\s@]`, 'i'), PAIR = new RegExp(`${SCHEME}[^\\s\\\\/?#@:]*:(?!\\d{1,5}(?:[\\\\/?#]|$))[^\\s@]{1,200}@[^\\s@]|(?<![a-z\\d+.-])https?:[^\\s\\\\/@]*:[^\\s@]{1,200}@\\S|(?<![:\\w/])\\/\\/[^\\s/?#@:]+:[^\\s/?#@]+@\\S`, 'i'), WHOLE = /^\s*[a-z][a-z\d+.-]*:[\\/]*[^\s\\/]*:(?!\d{1,5}(?:[\\/?#\s]|$))[^@]{1,200}@\S/i, INSIDE = new RegExp(`(?:${SCHEME}|(?<![\\w.-])(?:[\\w-]+\\.)+[a-z]{2,}(?::\\d+)?\\/)[^\\s]*?[;?&#]${KEY}=[^&#;\\s]`, 'i');
export function secretIn(s) {
  if (typeof s !== 'string' || !/[@=]|%40|%3d/i.test(s)) return ''; const L = [s]; for (let i = 0; i < 3 && /%[\da-f]{2}/i.test(L.at(-1)); i++) L.push(L.at(-1).replace(/(?:%[\da-f]{2})+/gi, x => { try { return decodeURIComponent(x); } catch { return x.replace(/%(40|3a|2f|3d|3f|26|23)/gi, (_, h) => String.fromCharCode(parseInt(h, 16))); } }));
  // a browser passes over a line break inside an address, and so does this
  return L.some(x => USER.test(x) || PAIR.test(x) || WHOLE.test(x)) || /[\t\r\n]/.test(s) && PAIR.test(s.replace(/[\t\r\n]/g, '')) ? 'a login' : L.some(x => INSIDE.test(x)) ? 'a session or access token' : '';
}
export const holdsLogin = s => !!secretIn(s);
// the message of an error from below may quote what it was given
export const plainError = e => String(e?.message || e?.code || e || '').replace(/\S*(?::\/|@)\S*/g, '…').replace(/(["'`“]).*?\1/g, '…').slice(0, 160);
