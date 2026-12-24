// what may be said back about something the caller or a page gave. a line that was turned down may hold a password that slipped into the
// wrong place, so it is named by where it stood and why it was turned down, and never by what it said

// somebody's signed-in session, written into the address
const KEY = '(?:(?:j|php|asp(?:\\.net)?_?)?sess(?:ion)?(?:[_-]?(?:id|key|token))?|sid|cookies?|(?:access|auth|id|refresh|bearer|session)[_-]?token|jwt|cftoken|cfid)';
export const SESSION = new RegExp(`[;?&#]${KEY}=.`, 'i');
const VALUE = new RegExp(`([;?&#]${KEY}=)[^&#;\\s]+`, 'gi'), LOGIN = /([a-z][a-z\d+.-]*:\/{2,3})[^\s/?#]*@/gi;
// an address to print: everything but a login or a session in it
export const shown = address => typeof address === 'string' ? address.replace(LOGIN, '$1').replace(VALUE, '$1[left out]') : address;
// a name to print: a file of this machine. what looks like an address, a login or a key is none
export const named = (s, other = 'it') => typeof s === 'string' && s.length <= 300 && !/[\0-\x1f]|:\/|@|:[^\\/]*:|\b(?:pass(?:word|wd|phrase)|secret|token|api.?key)\b|\bkey\s*[=:]/i.test(s) ? s : other;
// an option nobody knows is told by its name, when it reads like one
export const optionIn = s => { const m = /^--?[a-z][a-z-]{0,24}(?==|$)/i.exec(s); return m ? `unknown option ${m[0]}` : 'something that begins with a dash and is no option'; };
// words that hold an address with a login in it
export const holdsLogin = s => /(?:^|[\s"'(<])[a-z][a-z\d+.-]*:\/{0,3}[^\s/@]*:[^\s/@]+@\S/i.test(s) || /^\s*[a-z][a-z\d+.-]*:\/*[^\s/]*:[^@]{1,200}@\S/i.test(s);
// the message of an error from below may quote what it was given
export const plainError = e => String(e?.message || e?.code || e || '').replace(/\S*(?::\/|@)\S*/g, '…').replace(/(["'`“]).*?\1/g, '…').slice(0, 160);
