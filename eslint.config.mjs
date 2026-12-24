import tseslint from "typescript-eslint";
import { defineConfig, globalIgnores } from "eslint/config";

const eslintConfig = defineConfig([
  ...tseslint.configs.recommended,
  {
    rules: {
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-require-imports": "off",
    },
  },
  globalIgnores([
    "build/**",
    ".claude/**",
    "public/**",
    "packages/*/dist/**",
    "packages/convex-explorer/**",
    "packages/convex-mirror/node_modules/**",
    ".convex-edition/**",
    ".eval-runs/**",
  ]),
]);

export default eslintConfig;
