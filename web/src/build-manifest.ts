// Vite embeds the Python-generated manifest in this exact application bundle.
declare const __LAB_BUILD_MANIFEST__: {
  schema_version: number;
  commit: string;
  files: Record<string, { sha256: string; bytes: number }>;
};
export const buildManifest = __LAB_BUILD_MANIFEST__;
