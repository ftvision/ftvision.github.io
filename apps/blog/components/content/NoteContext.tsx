'use client';

import * as React from 'react';

// Standalone notes in component previews have no surrounding sequence.
const NoteContext = React.createContext<(id: string) => number>(() => 1);

export function NoteProvider({ children }: { children: React.ReactNode }) {
  const numbers = React.useRef(new Map<string, number>());
  const numberFor = React.useCallback((id: string) => {
    const notes = numbers.current;
    const existing = notes.get(id);
    if (existing !== undefined) return existing;

    const number = notes.size + 1;
    notes.set(id, number);
    return number;
  }, []);

  return <NoteContext.Provider value={numberFor}>{children}</NoteContext.Provider>;
}

export function useNoteNumber(id: string): number {
  const numberFor = React.useContext(NoteContext);
  return numberFor(id);
}
