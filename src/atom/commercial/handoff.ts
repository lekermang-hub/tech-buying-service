export type AtomHandoff = {
  text?: string;
  files?: File[];
};

const KEY = "atom.handoff.text";
let pendingFiles: File[] | undefined;

export function setAtomHandoff(next: AtomHandoff) {
  if (next.text?.trim()) sessionStorage.setItem(KEY, next.text.trim());
  if (next.files?.length) pendingFiles = next.files;
}

export function takeAtomHandoff(): AtomHandoff {
  const text = sessionStorage.getItem(KEY) || undefined;
  sessionStorage.removeItem(KEY);
  const files = pendingFiles;
  pendingFiles = undefined;
  return { text, files };
}
