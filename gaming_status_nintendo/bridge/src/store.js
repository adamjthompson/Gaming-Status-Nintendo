// The app's saved state, in one JSON file only the app can read: whether the
// user accepted the third-party notice, the secondary account's Nintendo
// session token and cached Nintendo Switch Online token, the tracked
// friends, and the last friend list.

import fs from 'node:fs/promises';
import path from 'node:path';

export class Store {
    constructor(dir) {
        this.file = path.join(dir, 'state.json');
        this.data = {};
        this.writing = Promise.resolve();
    }

    async load() {
        try {
            this.data = JSON.parse(await fs.readFile(this.file, 'utf-8'));
        } catch (err) {
            if (err.code !== 'ENOENT') throw err;
            this.data = {};
        }
    }

    get(key) {
        return this.data[key];
    }

    /** Merges `patch` into the state; a key set to undefined is removed. */
    set(patch) {
        for (const [key, value] of Object.entries(patch)) {
            if (value === undefined) delete this.data[key];
            else this.data[key] = value;
        }
        const body = JSON.stringify(this.data, null, 2);
        // Writes are queued so an older state can't land after a newer one.
        // A failed write is reported to its own caller only, so it doesn't
        // block the writes after it.
        this.writing = this.writing.catch(() => {}).then(async () => {
            const tmp = this.file + '.tmp';
            await fs.writeFile(tmp, body, {mode: 0o600});
            await fs.rename(tmp, this.file);
        });
        return this.writing;
    }
}
