// something that only one program at a time may do. the lock is one of the system on an open file, so it ends with the program that holds it,
// however that ends, and nobody ever has to guess whether one that was left behind still counts
import { Database } from 'bun:sqlite';
import { existsSync, writeFileSync } from 'fs';

// gives what lets go of it again, or null while another program holds it. where the disk knows no locks nobody is held up
export function hold(file) {
  let db; try { if (!existsSync(file)) writeFileSync(file, '', { flag: 'a', mode: 0o600 }); db = new Database(file); db.exec('PRAGMA busy_timeout = 0'); db.exec('BEGIN EXCLUSIVE'); return () => { try { db.exec('ROLLBACK'); } catch {} db.close(); }; }
  catch (e) { try { db?.close(); } catch {} return /^SQLITE_BUSY/.test(e.code || '') || /is locked/.test(e.message || '') ? null : () => {}; }
}
