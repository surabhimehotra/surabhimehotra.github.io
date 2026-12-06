import { cp, mkdir, rm } from 'node:fs/promises';
import { writeSearchMetadata } from './search-metadata.mjs';

if (!/^[a-z0-9]+$/.test(process.env.SANITY_STUDIO_PROJECT_ID || '')) {
  throw new Error('Set SANITY_STUDIO_PROJECT_ID to your Sanity project ID before building.');
}
if (process.env.SANITY_STUDIO_DATASET && !/^[a-z0-9_-]+$/.test(process.env.SANITY_STUDIO_DATASET)) {
  throw new Error('SANITY_STUDIO_DATASET contains unsupported characters.');
}

const output = new URL('../dist/', import.meta.url);
await rm(output, { recursive: true, force: true });
await mkdir(output);
await cp(new URL('../site/', import.meta.url), output, { recursive: true });
await writeSearchMetadata(output);
