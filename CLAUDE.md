# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

This is a TypeScript utility repo containing CLI tools for GitHub automation.

- `create-deployment-branch`: merges multiple source branches into a deployment target branch via the GitHub API.

## Commands

- **Run the deployment branch tool:** `pnpm create-deployment-branch -- --target <branch> --branches <a,b,c> --repo <owner/repo> [--base master]` (or directly: `tsx ./cli.ts create-deployment-branch --target ...`)
- **Install dependencies:** `pnpm install`
- **Lint:** `pnpm oxlint --type-aware --quiet`
- **Format:** `pnpm oxfmt --write .`
- **Format check:** `pnpm oxfmt .`
- **Type check:** `pnpm tsgo --noEmit` (uses TypeScript native preview)

## Tooling

- **Package manager:** pnpm (v10, enforced via `packageManager` field)
- **TypeScript runtime:** tsx (for running `.ts` files directly)
- **Type checker:** `@typescript/native-preview` (tsgo) — the Go-based TypeScript compiler
- **Linter:** oxlint with plugins: eslint, typescript, unicorn, react, oxc, jsdoc, import. `suspicious` and `correctness` categories are set to `deny`
- **Formatter:** oxfmt with import sorting enabled
- **Git hooks:** husky + lint-staged (runs on pre-commit)

## Code Style

- Formatter and linter configs are in `.oxfmtrc.json` and `.oxlintrc.json` at the repo root
- GitHub auth tokens resolve from `GITHUB_TOKEN` / `GH_TOKEN` env vars, falling back to `gh auth token`
- All exports, as well as top-level variables and functions in a module, must include block comments describing their purpose (do not explain the implementation details). All comments must be written in English.
- All properties in interfaces or object types must include block comments (keep each comment to a single line whenever possible).
- Code must be well-structured, easy to understand and maintain, and follow the Single Responsibility Principle.
- A module file should not contain too many unrelated concerns. Keep each module focused on a single responsibility as much as possible.
- All dependencies should be added into `devDependencies` since we're using bundler to create single executable script without need of external dependencies.
