// The file select's data, apart from the UI: which save folder a file is, and what the mod remembers about each file.
// A file N plays in the mod's own save folder named "perfilN" (saves.profile(name)), as the emulator mod's folders were.

import type { Value } from "longshot";

export const FILES = 30;
export const PER_PAGE = 6;
export const PAGES = FILES / PER_PAGE;
export const NAME_MAX = 12;

export interface FileInfo {
  /** The name the player gave the file ("" for none). */
  name: string;
  /** True once the game saved in this file while the mod ran. */
  used: boolean;
  /** Hearts and map at the last save, for the row's second line. */
  hearts?: number;
  map?: string;
}

export type Infos = Record<number, FileInfo>;

export const profileName = (n: number) => `perfil${n}`;

/** Which file a save folder name is, or null for the base folder, the player's own saves or any other name. */
export function fileOfProfile(name: string | null | undefined): number | null {
  const m = /^perfil(\d{1,2})$/.exec(name ?? "");
  const n = m ? Number(m[1]) : 0;
  return n >= 1 && n <= FILES ? n : null;
}

export const pageOf = (n: number) => Math.floor((n - 1) / PER_PAGE);
export const filesOnPage = (page: number) => Array.from({ length: PER_PAGE }, (_, i) => page * PER_PAGE + i + 1);

/** A name as the file select takes it: letters, digits, spaces, at most NAME_MAX. */
export const cleanName = (s: string) => s.replace(/[^A-Za-z0-9 ]/g, "").slice(0, NAME_MAX).trim();

/** The stored "files" value in its shape; anything else is dropped (storage gives back plain values). */
export function readInfos(stored: Value): Infos {
  const out: Infos = {};
  if (stored === null || typeof stored !== "object" || Array.isArray(stored))
    return out;
  for (const [key, v] of Object.entries(stored)) {
    const n = Number(key);
    if (!Number.isInteger(n) || n < 1 || n > FILES || v === null || typeof v !== "object" || Array.isArray(v))
      continue;
    const info: FileInfo = { name: typeof v.name === "string" ? v.name : "", used: v.used === true };
    if (typeof v.hearts === "number") info.hearts = v.hearts;
    if (typeof v.map === "string") info.map = v.map;
    out[n] = info;
  }
  return out;
}

export const infoOf = (infos: Infos, n: number): FileInfo => infos[n] ?? { name: "", used: false };

/** The row's text: "File 3  LINK" and a second line, or "Empty". */
export function rowText(n: number, info: FileInfo): { head: string; sub: string } {
  const head = info.name ? `File ${n}  ${info.name}` : `File ${n}`;
  if (!info.used) return { head, sub: "Empty" };
  const hearts = info.hearts === undefined ? "" : `${info.hearts} hearts`;
  return { head, sub: [hearts, info.map ?? ""].filter(Boolean).join("  ") || "Has saves" };
}
