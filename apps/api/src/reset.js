// Deletes the saved data so the next start recreates the sample tutors.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const file = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'db.json');
fs.rmSync(file, { force: true });
console.log('Data cleared. Sample tutors return the next time the API starts.');
