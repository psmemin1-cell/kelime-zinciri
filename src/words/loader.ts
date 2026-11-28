/**
 * Kelime listesi yönetimi: gömülü liste her zaman vardır; uzaktan indirilen liste
 * yalnızca doğrulanırsa ve sürümü daha büyükse onun yerine geçer.
 * I/O dışarıdan verilir (WordlistIO), böylece mantık test edilebilir.
 */
import type { Len, Pools } from '../game/types';
import {
  LENGTHS,
  parseDaily,
  parseManifest,
  parsePools,
  validateRemoteWordlist,
  type DailyPayload,
  type Wordlist,
} from './validate';

export type { Wordlist } from './validate';

export const WORDLIST_META_KEY = 'wz:wordlist';
export const CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000;
export const DAILY_TIMEOUT_MS = 2000;
export const FETCH_TIMEOUT_MS = 10000;

export type WordlistMeta = {
  lastCheck?: number;
  /** İndirilip doğrulanmış en yeni liste. */
  downloadedVersion?: number;
  downloadedUpdatedAt?: string;
  /** false: indirildi ama yarım tur olduğu için henüz devreye alınmadı. */
  applied?: boolean;
};

export interface WordlistIO {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  readFile(name: string): Promise<string | null>;
  writeFile(name: string, content: string): Promise<void>;
  deleteFile(name: string): Promise<void>;
  /** Zaman aşımlı GET; başarısızsa hata fırlatır. */
  fetchText(url: string, timeoutMs: number): Promise<string>;
}

export type CheckResult =
  | 'disabled'
  | 'too-soon'
  | 'offline'
  | 'up-to-date'
  | 'rejected'
  | 'updated'
  | 'pending';

const fileName = (v: number) => `wordlist-v${v}.json`;

export type ActiveWordlist = Wordlist & { allowedSets: Record<Len, Set<string>>; source: 'embedded' | 'downloaded' };

export function withSets(w: Wordlist, source: ActiveWordlist['source']): ActiveWordlist {
  const allowedSets = {} as Record<Len, Set<string>>;
  for (const len of LENGTHS) allowedSets[len] = new Set(w.allowed[len]);
  return { ...w, allowedSets, source };
}

export class WordlistManager {
  active: ActiveWordlist;
  meta: WordlistMeta = {};

  constructor(
    private io: WordlistIO,
    private embedded: Wordlist,
    private versionUrl: string,
    private now: () => number = Date.now,
  ) {
    this.active = withSets(embedded, 'embedded');
  }

  get onlineEnabled(): boolean {
    return this.versionUrl.trim().length > 0;
  }

  private async saveMeta() {
    try {
      await this.io.setItem(WORDLIST_META_KEY, JSON.stringify(this.meta));
    } catch {
      /* kayıt yazılamazsa sessizce geç */
    }
  }

  /** Kayıtlı meta ve (varsa) devreye alınmış indirilmiş listeyi yükler. */
  async init(hasActiveRun: boolean): Promise<void> {
    try {
      const raw = await this.io.getItem(WORDLIST_META_KEY);
      const parsed = raw ? (JSON.parse(raw) as WordlistMeta) : {};
      this.meta = parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      this.meta = {};
    }
    if (this.meta.downloadedVersion !== undefined && !this.meta.applied && !hasActiveRun) {
      this.meta.applied = true;
      await this.saveMeta();
    }
    if (this.meta.applied) await this.loadDownloaded();
  }

  /** Okuma sırası: indirilmiş liste (sürüm daha büyükse) → gömülü liste. */
  private async loadDownloaded(): Promise<boolean> {
    const v = this.meta.downloadedVersion;
    if (v === undefined || v <= this.embedded.version) {
      this.active = withSets(this.embedded, 'embedded');
      return false;
    }
    try {
      const text = await this.io.readFile(fileName(v));
      if (!text) throw new Error('dosya yok');
      const data = JSON.parse(text) as { updatedAt?: string; answers?: unknown; allowed?: unknown };
      const answers = parsePools(JSON.stringify(data.answers));
      const allowed = parsePools(JSON.stringify(data.allowed));
      if (!answers.ok || !allowed.ok) throw new Error('bozuk liste');
      this.active = withSets(
        { version: v, updatedAt: data.updatedAt ?? this.meta.downloadedUpdatedAt ?? '', answers: answers.value, allowed: allowed.value },
        'downloaded',
      );
      return true;
    } catch {
      // Bozuk dosya: gömülü listeye dön, meta temizlensin.
      this.active = withSets(this.embedded, 'embedded');
      this.meta = { lastCheck: this.meta.lastCheck };
      await this.saveMeta();
      return false;
    }
  }

  /** Yarım tur bittikten sonra bekleyen güncellemeyi devreye alır. */
  async applyPendingIfIdle(hasActiveRun: boolean): Promise<boolean> {
    if (hasActiveRun || this.meta.downloadedVersion === undefined || this.meta.applied) return false;
    this.meta.applied = true;
    await this.saveMeta();
    return this.loadDownloaded();
  }

  get hasPending(): boolean {
    return this.meta.downloadedVersion !== undefined && !this.meta.applied;
  }

  /** version.json'u en fazla günde bir kez (force ile hemen) kontrol eder. Hata göstermez. */
  async checkForUpdate(opts: { force?: boolean; hasActiveRun: boolean }): Promise<CheckResult> {
    if (!this.onlineEnabled) return 'disabled';
    const now = this.now();
    if (!opts.force && this.meta.lastCheck !== undefined && now - this.meta.lastCheck < CHECK_INTERVAL_MS && now >= this.meta.lastCheck) {
      return 'too-soon';
    }
    let manifestText: string;
    try {
      manifestText = await this.io.fetchText(this.versionUrl, FETCH_TIMEOUT_MS);
    } catch {
      return 'offline';
    }
    this.meta.lastCheck = now;
    const manifest = parseManifest(manifestText);
    if (!manifest.ok) {
      await this.saveMeta();
      return 'rejected';
    }
    const known = Math.max(this.embedded.version, this.meta.downloadedVersion ?? 0);
    if (manifest.value.version <= known) {
      await this.saveMeta();
      return 'up-to-date';
    }
    let answersText: string;
    let allowedText: string;
    try {
      answersText = await this.io.fetchText(manifest.value.answersUrl, FETCH_TIMEOUT_MS);
      allowedText = await this.io.fetchText(manifest.value.allowedUrl, FETCH_TIMEOUT_MS);
    } catch {
      await this.saveMeta();
      return 'offline';
    }
    const result = validateRemoteWordlist(manifest.value, answersText, allowedText);
    if (!result.ok) {
      // Dosyanın tamamı reddedilir; etkin liste ve kayıt değişmez.
      await this.saveMeta();
      return 'rejected';
    }
    const w = result.value;
    const oldVersion = this.meta.downloadedVersion;
    await this.io.writeFile(
      fileName(w.version),
      JSON.stringify({ version: w.version, updatedAt: w.updatedAt, answers: w.answers, allowed: w.allowed }),
    );
    this.meta.downloadedVersion = w.version;
    this.meta.downloadedUpdatedAt = w.updatedAt;
    this.meta.applied = !opts.hasActiveRun;
    await this.saveMeta();
    if (oldVersion !== undefined && oldVersion !== w.version && this.meta.applied) {
      await this.io.deleteFile(fileName(oldVersion)).catch(() => undefined);
    }
    if (this.meta.applied) {
      await this.loadDownloaded();
      return 'updated';
    }
    return 'pending';
  }

  isAllowed(word: string, len: Len): boolean {
    return this.active.allowedSets[len]?.has(word) ?? false;
  }

  get answers(): Pools {
    return this.active.answers;
  }
}

/** Günün kelimelerini uzaktan dener (2 sn); başarısızsa null döner, çağıran yerel seed'e düşer. */
export async function fetchDailyWords(
  io: Pick<WordlistIO, 'fetchText'>,
  baseUrl: string,
  date: string,
): Promise<DailyPayload | null> {
  if (!baseUrl.trim()) return null;
  try {
    const url = `${baseUrl.replace(/\/+$/, '')}/daily/${date}.json`;
    const text = await io.fetchText(url, DAILY_TIMEOUT_MS);
    const r = parseDaily(text, date);
    return r.ok ? r.value : null;
  } catch {
    return null;
  }
}
