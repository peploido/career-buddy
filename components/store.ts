"use client";
import { useEffect, useState } from "react";

/** State kept in this browser. Demo and private data use different keys. */
export function useStored<T>(key: string, initial: () => T) {
  const [state, setState] = useState<{ value: T; ready: boolean }>(() => ({ value: initial(), ready: false }));
  useEffect(() => {
    let value = initial();
    try { const saved = localStorage.getItem(key); if (saved) value = JSON.parse(saved); } catch {}
    setState({ value, ready: true });
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (next: T | ((prev: T) => T)) => setState(s => {
    const value = typeof next === "function" ? (next as (p: T) => T)(s.value) : next;
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
    return { ...s, value };
  });
  return [state.value, set, state.ready] as const;
}

export const STAGES = ["Saved", "Applied", "Interview", "Offer", "Rejected"];
export type Card = { id: string; company: string; title: string; url: string; text: string; note: string; stage: string };
