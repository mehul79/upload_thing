export const PASTE_FORMATS = [
  { value: "txt", label: "Plain text" },
  { value: "md", label: "Markdown" },
  { value: "py", label: "Python" },
  { value: "cpp", label: "C++" },
  { value: "c", label: "C" },
  { value: "js", label: "JavaScript" },
  { value: "ts", label: "TypeScript" },
  { value: "tsx", label: "TSX" },
  { value: "java", label: "Java" },
  { value: "go", label: "Go" },
  { value: "rs", label: "Rust" },
  { value: "html", label: "HTML" },
  { value: "css", label: "CSS" },
  { value: "json", label: "JSON" },
  { value: "yaml", label: "YAML" },
  { value: "sql", label: "SQL" },
  { value: "sh", label: "Shell" },
  { value: "csv", label: "CSV" },
];

const TEXT_EXTENSIONS = new Set([
  ...PASTE_FORMATS.map((format) => format.value),
  ..."jsx mjs cjs h hpp cc cs rb php swift kt lua r xml svg yml toml ini cfg conf env log tsv bat ps1 vue svelte scss diff patch tex dockerfile makefile gitignore".split(
    " ",
  ),
]);

export const isTextFile = (name: string) => TEXT_EXTENSIONS.has(name.split(".").pop()!.toLowerCase());

export function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
}

export function formatRemaining(ms: number) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  const [d, h, m, s] = [seconds / 86400, (seconds / 3600) % 24, (seconds / 60) % 60, seconds % 60].map(Math.floor);
  if (d) return `${d}d ${h}h`;
  if (h) return `${h}h ${m}m`;
  return `${m}:${String(s).padStart(2, "0")}`;
}
