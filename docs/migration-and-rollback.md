# SkillSwap — Database Migration & Rollback Plan

**Roll no.:** `2601010037`  
**Scope:** SQLite member store (`database/skillswap.sqlite` / configured `DB_PATH`) schema upgrade for server-verified Google sign-in (`POST /members/google`) and Firestore rules update (`firestore.rules`).

---

## 1. Summary of Schema Changes

`members.cjs` runs an idempotent, additive migration (`migrateUsersSchema(db)`) on startup after creating base tables:

1. Checks existing columns on `users` via `PRAGMA table_info(users)`.
2. Adds `google_uid TEXT` if missing:
   ```sql
   ALTER TABLE users ADD COLUMN google_uid TEXT;
   ```
3. Adds `email TEXT NOT NULL DEFAULT ''` if missing:
   ```sql
   ALTER TABLE users ADD COLUMN email TEXT NOT NULL DEFAULT '';
   ```
4. Creates a unique partial index so each verified Firebase/Google UID maps to at most one isolated member row while preserving NULLs for username/password accounts:
   ```sql
   CREATE UNIQUE INDEX IF NOT EXISTS idx_users_google_uid
     ON users(google_uid)
     WHERE google_uid IS NOT NULL;
   ```
5. Updates `POST /members/login` to reject empty-password (Google-only) accounts with `401` rather than attempting password verification.
6. Expands validated `study` JSON payloads stored in `study_data` with `notesSavedAt`, `watchedSec`, `completed`, `startedAt`, `history.{category,skill,route}`, and `dismissedIds`. Existing rows missing these fields load safely with deterministic defaults via `validStudy()`.

### Compatibility & Zero-Downtime Guarantee
- **Additive only:** Existing username/password rows in `users`, `sessions`, `offers`, `bookings`, `ledger`, `reviews`, and `study_data` are never rewritten or dropped.
- **Idempotent:** Restarting the server multiple times safely skips columns/indexes that already exist.
- **No external dependencies:** Uses Node built-in `node:sqlite` (`DatabaseSync`) and `node:crypto` (`RSA-SHA256` against Google's X.509 certificate endpoint).

---

## 2. Pre-Migration Backup Procedure

Before upgrading a production SQLite file:

```bash
# 1. Stop the running SkillSwap process (or ensure no active writes)
# 2. Take a consistent copy of the SQLite database (including WAL/SHM if present)
mkdir -p backups
cp database/skillswap.sqlite "backups/skillswap-$(date +%Y%m%d-%H%M%S).sqlite"
[ -f database/skillswap.sqlite-wal ] && cp database/skillswap.sqlite-wal "backups/skillswap-$(date +%Y%m%d-%H%M%S).sqlite-wal"
[ -f database/skillswap.sqlite-shm ] && cp database/skillswap.sqlite-shm "backups/skillswap-$(date +%Y%m%d-%H%M%S).sqlite-shm"

# 3. Verify integrity of the backup copy
node -e "const {DatabaseSync}=require('node:sqlite'); const db=new DatabaseSync(process.argv[1]); console.log(db.prepare('PRAGMA integrity_check').all());" backups/skillswap-*.sqlite
```

---

## 3. Rollout Verification

After starting the upgraded server (`node server.js`):

1. Verify schema columns and partial index:
   ```bash
   node -e "const {DatabaseSync}=require('node:sqlite'); const db=new DatabaseSync('database/skillswap.sqlite'); console.log(db.prepare('PRAGMA table_info(users)').all()); console.log(db.prepare('PRAGMA index_list(users)').all());"
   ```
2. Run the full automated test suite (including `members.test.cjs` and `workspace.test.cjs`):
   ```bash
   npm test
   ```
3. Confirm existing username/password accounts can sign in and access their intact credits, bookings, offers, and notes.
4. Confirm `POST /members/google` rejects malformed/unverified tokens (`401`) and provisions isolated 10-credit accounts for verified Firebase RS256 ID tokens.

---

## 4. Rollback Procedure

If an unexpected regression requires reverting to the previous release:

1. **Stop the upgraded server.**
2. **Restore application source** to the previous known-good archive/commit.
3. **Database rollback options:**
   - **Preferred (zero data loss for existing password users):** The `google_uid` and `email` columns are purely additive and ignored by older `SELECT id, username, pass_hash, avatar, bio FROM users` queries. However, if any Google-only rows were created (`pass_hash = ''`), either keep the backup snapshot or cleanly archive them before reverting.
   - **Full snapshot restore (exact pre-upgrade state):**
     ```bash
     rm -f database/skillswap.sqlite database/skillswap.sqlite-wal database/skillswap.sqlite-shm
     cp backups/skillswap-<timestamp>.sqlite database/skillswap.sqlite
     ```
4. **Firestore rules rollback (if needed):**
   - Revert `/firestore.rules` to the prior version and deploy via Firebase CLI / AI Studio Firebase deploy tool.
5. **Restart and smoke-test:**
   - Start `node server.js`, verify `GET /#home`, public demo booking/cancellation, and password login.
