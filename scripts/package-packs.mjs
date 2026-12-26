// SPDX-License-Identifier: Apache-2.0
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { buildServerJson } from '@colorado-startups/character-kit/pack';

const cfg = JSON.parse(readFileSync(new URL('../pack/pack.config.json', import.meta.url), 'utf8'));
mkdirSync(new URL('../dist', import.meta.url), { recursive: true });
const serverJson = buildServerJson(cfg.serverJson);
writeFileSync(new URL('../dist/server.json', import.meta.url), `${JSON.stringify(serverJson, null, 2)}\n`, 'utf8');
