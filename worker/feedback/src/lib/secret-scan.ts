/**
 * Pre-storage secret detection.
 *
 * A wallet bug report can contain a seed phrase, a private key, or a
 * screenshot of either. Publishing that to a public GitHub issue is
 * irreversible and immediately indexed. This runs BEFORE anything is
 * stored or drafted.
 *
 * Bias: high recall. A false positive costs one human review. A false
 * negative costs someone their funds. Quarantine, never log the value.
 */

import { BIP39 } from './bip39';

export type ScanHit = { kind: string; note: string };

/**
 * BIP-39 structural detection.
 *
 * We deliberately do not require the 2048-word list to be present. A run of
 * 12/15/18/21/24 consecutive lowercase alpha tokens of 3-8 chars is the
 * structural signature; the wordlist only raises precision. If
 * `wordlist` is supplied, we additionally require a high match ratio.
 */
export function detectMnemonic(text: string, wordlist?: Set<string>): ScanHit | null {
  const VALID_LENGTHS = new Set([12, 15, 18, 21, 24]);
  const tokens = text.toLowerCase().match(/[a-z]+/g) ?? [];

  const MIN_PHRASE = 12;
  /** 11 different words of 12, the same ~90% bar as a whole run: one typo still counts as a phrase. */
  const MIN_WINDOW_HITS = 11;

  let run: string[] = [];
  const flush = (): ScanHit | null => {
    if (VALID_LENGTHS.has(run.length)) {
      if (!wordlist) return { kind: 'mnemonic', note: `${run.length}-word sequence` };
      const hits = run.filter((w) => wordlist.has(w)).length;
      if (hits / run.length >= 0.9) return { kind: 'mnemonic', note: `${run.length}-word sequence` };
    }
    // A phrase inside a sentence. Ordinary words of 3-8 letters before or after
    // it join the same run ("is this right? abandon ability …"), so the run is
    // no longer 12 or 24 long and the check above misses it. With the wordlist
    // we can look for the phrase itself: any 12 consecutive words of which at
    // least 11 are DIFFERENT BIP-39 words. Distinct, because a real phrase
    // rarely repeats a word while list-style reviews do ("very good, very
    // simple, very clean …", "please help please fix please …"). Without the
    // wordlist there is nothing to tell a phrase from prose, so a long run alone
    // is not flagged.
    if (wordlist && run.length > MIN_PHRASE) {
      for (let start = 0; start + MIN_PHRASE <= run.length; start++) {
        const distinct = new Set(run.slice(start, start + MIN_PHRASE).filter((w) => wordlist.has(w)));
        if (distinct.size >= MIN_WINDOW_HITS) {
          return { kind: 'mnemonic', note: `${MIN_PHRASE}-word sequence within ${run.length} words` };
        }
      }
    }
    return null;
  };

  for (const t of tokens) {
    if (t.length >= 3 && t.length <= 8) {
      run.push(t);
    } else {
      const hit = flush();
      if (hit) return hit;
      run = [];
    }
  }
  return flush();
}

/** Hex-encoded key material: 32 or 64 bytes, with or without 0x. */
export function detectHexKey(text: string): ScanHit | null {
  const m = text.match(/\b(?:0x)?[0-9a-fA-F]{64}\b|\b(?:0x)?[0-9a-fA-F]{128}\b/);
  return m ? { kind: 'hex_key', note: `${m[0].length} hex chars` } : null;
}

/**
 * Miden-specific and generic wallet artifacts.
 * Extend as the wallet's export formats evolve — keep this list in sync
 * with src/lib/miden/back/ in 0xMiden/wallet.
 */
export function detectWalletArtifacts(text: string): ScanHit | null {
  const patterns: Array<[RegExp, string]> = [
    [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'pem_private_key'],
    [/\b(seed\s*phrase|recovery\s*phrase|mnemonic)\b\s*[:=]/i, 'labelled_seed'],
    [/\bsecret[_-]?key\b\s*[:=]\s*\S+/i, 'labelled_secret_key'],
    [/\bprivate[_-]?key\b\s*[:=]\s*\S+/i, 'labelled_private_key'],
    [/\bghp_[A-Za-z0-9]{36}\b|\bgho_[A-Za-z0-9]{36}\b|\bgithub_pat_[A-Za-z0-9_]{22,}\b/, 'github_token'],
  ];
  for (const [re, kind] of patterns) {
    if (re.test(text)) return { kind, note: 'pattern match' };
  }
  return null;
}

/**
 * The wordlist defaults ON. It is a parameter only so tests can exercise the
 * structural detector in isolation — production must never run without it, or
 * ordinary prose containing a 12-word run gets quarantined and silently lost.
 */
export function scanForSecrets(text: string, wordlist: Set<string> = BIP39): ScanHit[] {
  const plain = normaliseForScan(text);
  return [
    detectMnemonic(plain, wordlist),
    detectHexKey(plain),
    detectWalletArtifacts(plain),
  ].filter((h): h is ScanHit => h !== null);
}

/**
 * The text as a reader would see it. Compatibility forms (full-width letters,
 * ligatures) become plain letters, and invisible format characters (zero-width
 * spaces, soft hyphens, direction marks) are removed, so a phrase cannot be
 * hidden from the detectors by characters nobody can see.
 */
export function normaliseForScan(text: string): string {
  return text.normalize('NFKC').replace(/\p{Cf}/gu, '');
}

/**
 * TODO: OCR pass on image attachments before they leave quarantine.
 * Screenshots of a recovery screen are the highest-risk vector and are
 * invisible to text scanning. Until this exists, images must not be
 * referenced in any draft — hold them in R2 under a quarantine prefix.
 */
