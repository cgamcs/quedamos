import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/**
 * Feature boundaries:
 * - Another feature is imported only through its public entry: "@/features/x"
 *   (server) or "@/features/x/client" (client components). Inside a feature, use relative paths.
 * - shared/ and db/ never import features/ or app/.
 */
const featureEntry = {
  group: ["@/features/*/*", "!@/features/*/client"],
  message: "Importa otra feature solo por su index.ts (\"@/features/x\") o su client.ts. Dentro de la misma feature usa rutas relativas.",
};

const config = [
  ...nextVitals,
  ...nextTs,
  { ignores: [".next/**", "node_modules/**", "src/db/migrations/**", "next-env.d.ts"] },
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: { "no-restricted-imports": ["error", { patterns: [featureEntry] }] },
  },
  {
    files: ["src/shared/**/*.{ts,tsx}", "src/db/client.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [{ group: ["@/features/**", "@/app/**", "../features/**"], message: "shared/ y db/ no dependen de features ni de app." }] },
      ],
    },
  },
];

export default config;
