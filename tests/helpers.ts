import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Pools } from '../src/game/types';

const words = (f: string) => readFileSync(join(__dirname, '..', 'assets', 'words', f), 'utf8');

export const answersText = words('answers.json');
export const allowedText = words('allowed.json');
export const ANSWERS = JSON.parse(answersText) as Pools;
export const ALLOWED = JSON.parse(allowedText) as Pools;
