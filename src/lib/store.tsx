"use client";

// Single client-side store. The dataset lives in localStorage so edits and
// imports survive reloads. The bundled file (data/prospects.json) is the
// starting point; demo data is only loaded when someone asks for it.

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import bundled from "../../data/prospects.json";
import demo from "../../data/demo.json";
import type { Dataset, OutreachDraft, Prospect } from "./types";
import { parseImport } from "./importer";
import { scoreProspect } from "./scoring";
import { defaultDraftSet } from "./outreach";

const STORAGE_KEY = "expansion-radar:v1";

function fromRaw(raw: unknown, meta: Dataset["meta"]): Dataset {
  const r = parseImport("bundled.json", JSON.stringify(raw));
  return { meta, prospects: r.prospects, outreach: r.outreach };
}

export const bundledDataset = (): Dataset => {
  const b = bundled as { meta?: { label?: string } };
  return fromRaw(bundled, { label: b.meta?.label || "Research dataset", isDemo: false, source: "data/prospects.json" });
};

export const demoDataset = (): Dataset => {
  const d = fromRaw(demo, { label: "Demonstration data (fictional)", isDemo: true, source: "data/demo.json" });
  const ranked = [...d.prospects].sort((a, b) => scoreProspect(b).total - scoreProspect(a).total);
  return { ...d, outreach: defaultDraftSet(ranked) };
};

interface Store {
  hydrated: boolean;
  dataset: Dataset;
  setDataset: (d: Dataset) => void;
  upsertDraft: (d: OutreachDraft) => void;
  deleteDraft: (id: string) => void;
  selectedId: string | null;
  select: (id: string | null) => void;
  byId: (id: string) => Prospect | undefined;
  order: string[]; // visible table order, used for j/k navigation in the detail panel
  setOrder: (ids: string[]) => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [dataset, setDatasetState] = useState<Dataset>({ meta: { label: "", isDemo: false }, prospects: [], outreach: [] });
  const [hydrated, setHydrated] = useState(false);
  const [selectedId, select] = useState<string | null>(null);
  const [order, setOrder] = useState<string[]>([]);

  useEffect(() => {
    let initial = bundledDataset();
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) initial = JSON.parse(saved) as Dataset;
    } catch {
      /* corrupted storage — fall back to bundled file */
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from localStorage
    setDatasetState(initial);
    setHydrated(true);
  }, []);

  const setDataset = useCallback((d: Dataset) => {
    setDatasetState(d);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(d));
  }, []);

  const update = useCallback((fn: (d: Dataset) => Dataset) => {
    setDatasetState((prev) => {
      const next = fn(prev);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const value = useMemo<Store>(() => {
    const index = new Map(dataset.prospects.map((p) => [p.id, p]));
    return {
      hydrated,
      dataset,
      setDataset,
      upsertDraft: (d) =>
        update((prev) => {
          const exists = prev.outreach.some((x) => x.id === d.id);
          const next = { ...d, updatedAt: new Date().toISOString() };
          return { ...prev, outreach: exists ? prev.outreach.map((x) => (x.id === d.id ? next : x)) : [...prev.outreach, next] };
        }),
      deleteDraft: (id) => update((prev) => ({ ...prev, outreach: prev.outreach.filter((x) => x.id !== id) })),
      selectedId,
      select,
      byId: (id) => index.get(id),
      order,
      setOrder,
    };
  }, [dataset, hydrated, selectedId, order, setDataset, update]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore must be used inside <StoreProvider>");
  return s;
}

/** Prospects with their computed score, memoised per dataset. */
export function useScored() {
  const { dataset } = useStore();
  return useMemo(() => dataset.prospects.map((p) => ({ p, s: scoreProspect(p) })), [dataset.prospects]);
}
