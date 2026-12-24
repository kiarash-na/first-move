import jsxA11y from "eslint-plugin-jsx-a11y"
import react from "eslint-plugin-react"
import reactHooks from "eslint-plugin-react-hooks"
import { defineConfig, globalIgnores } from "eslint/config"
import tseslint from "typescript-eslint"

// Code boundary of the AI layer (PLAN-AGENT-00 § Folders). `boundary.test.ts` checks the same
// rules on resolved paths, so relative imports cannot slip past.
const AI_LAYER = ["@/lib/ai", "@/lib/ai/*", "@/lib/assistant", "@/lib/assistant/*", "@/lib/mail-agent", "@/lib/mail-agent/*", "@/workflows", "@/workflows/*", "@/emails", "@/emails/*"]
const AGENT_UI = ["**/_agent", "**/_agent/*"]
const restrict = (group, message) => ({ "no-restricted-imports": ["error", { patterns: [{ group, message }] }] })

/** React's own rules, the accessibility rules that catch real mistakes, and the TypeScript set. */
const base = [
  {
    files: ["**/*.{js,jsx,mjs,ts,tsx,mts}"],
    plugins: { react, "react-hooks": reactHooks, "jsx-a11y": jsxA11y },
    settings: { react: { version: "19" } },
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    rules: {
      ...react.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      "react/no-unknown-property": "off",
      "react/react-in-jsx-scope": "off",
      "react/prop-types": "off",
      "react/jsx-no-target-blank": "off",
      "jsx-a11y/alt-text": ["warn", { elements: ["img"] }],
      "jsx-a11y/aria-props": "warn",
      "jsx-a11y/aria-proptypes": "warn",
      "jsx-a11y/aria-unsupported-elements": "warn",
      "jsx-a11y/role-has-required-aria-props": "warn",
      "jsx-a11y/role-supports-aria-props": "warn",
    },
  },
  ...tseslint.configs.recommended,
  { rules: { "@typescript-eslint/no-unused-vars": "warn", "@typescript-eslint/no-unused-expressions": "warn" } },
]

const eslintConfig = defineConfig([
  ...base,
  {
    files: [
      "lib/{project,quick-check,business-plan,storage,store,i18n,dashboard,legal,examples,theme,docs}/**",
      "lib/utils.ts",
      "components/**",
      "app/**",
    ],
    ignores: ["app/*/(dashboard)/dashboard/_agent/**", "app/*/(dashboard)/dashboard/connect/**", "app/*/(dashboard)/dashboard/ai-score/**", "app/*/(docs)/mail/**", "app/api/**"],
    rules: restrict([...AI_LAYER, ...AGENT_UI], "Core code never imports the AI layer (PLAN-AGENT-00 § Boundary)."),
  },
  {
    // The one allowed touch point in the shell (PLAN-AGENT-00): the assistant's launcher; `boundary.test.ts` allows the same import.
    files: ["app/*/(dashboard)/dashboard/_components/dashboard-shell.tsx"],
    rules: restrict([...AI_LAYER, "**/_agent/*", "!**/_agent/agent-launcher"], "Core code never imports the AI layer (PLAN-AGENT-00 § Boundary); the shell may import only the assistant's launcher."),
  },
  {
    files: ["lib/assistant/**"],
    rules: restrict(["@/lib/mail-agent", "@/lib/mail-agent/*", "@/workflows", "@/workflows/*", "@/emails", "@/emails/*", "@tanstack/react-start/server-only"], "The in-app assistant runs in the browser and never imports the email agent."),
  },
  {
    files: ["lib/mail-agent/**", "workflows/**", "emails/**"],
    rules: restrict(["@/lib/assistant", "@/lib/assistant/*", ...AGENT_UI], "The email agent never imports the in-app assistant."),
  },
  {
    files: ["lib/ai/**"],
    rules: restrict(["react", "react-dom", "react/*", "react-dom/*", "@tanstack/*", ...AI_LAYER.filter((spec) => !spec.startsWith("@/lib/ai")), ...AGENT_UI], "lib/ai is the isomorphic core: no React, router, server-only or agent code."),
  },
  globalIgnores([
    // Build output and the generated route tree:
    ".cloudflare/**",
    ".wrangler/**",
    "dist/**",
    "routeTree.gen.ts",
    // Parallel phase worktrees (D-35) and test output:
    ".claude/**",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
  ]),
])

export default eslintConfig
