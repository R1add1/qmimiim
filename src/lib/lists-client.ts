"use client";
import { useCallback, useEffect, useState } from "react";
import type { BasketItem } from "./types";

export type LocalList = { id: string; name: string; items: BasketItem[] };
export type ListsState = { lists: LocalList[]; activeId: string };

const KEY = "qi_lists_v1";
const EVT = "qi-lists-changed";
const uid = () => (globalThis.crypto?.randomUUID?.() ?? `l${Date.now()}${Math.random().toString(16).slice(2)}`);

function fresh(): ListsState {
  const id = uid();
  return { lists: [{ id, name: "Lista ime", items: [] }], activeId: id };
}

export function readLists(): ListsState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as ListsState;
      if (s.lists?.length && s.lists.some((l) => l.id === s.activeId)) return s;
    }
  } catch { /* i dëmtuar */ }
  return fresh();
}

export function writeLists(s: ListsState) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage i plotë */ }
  window.dispatchEvent(new Event(EVT));
}

export function addToActiveList(productId: string, qty = 1) {
  const s = readLists();
  const list = s.lists.find((l) => l.id === s.activeId)!;
  const it = list.items.find((i) => i.productId === productId);
  if (it) it.qty = Math.min(99, it.qty + qty); else list.items.push({ productId, qty });
  writeLists(s);
  return list.name;
}

export function useLists() {
  const [state, setState] = useState<ListsState | null>(null);
  useEffect(() => {
    const sync = () => setState(readLists());
    sync();
    window.addEventListener(EVT, sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener(EVT, sync); window.removeEventListener("storage", sync); };
  }, []);
  const update = useCallback((fn: (s: ListsState) => void) => {
    const s = readLists(); fn(s); writeLists(s);
  }, []);
  return { state, update, uid };
}

export const FAV_KEY = "qi_favs_v1";
export function readFavs(): string[] {
  try { return JSON.parse(localStorage.getItem(FAV_KEY) ?? "[]"); } catch { return []; }
}
export function writeFavs(ids: string[]) {
  try { localStorage.setItem(FAV_KEY, JSON.stringify(ids)); } catch { /* */ }
  window.dispatchEvent(new Event("qi-favs-changed"));
}
