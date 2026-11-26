// Loads apps/api/.env if it exists. Imported first so every other file sees the values.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
try {
  process.loadEnvFile(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '.env'));
} catch {
  // No .env file: the defaults in .env.example are used.
}
