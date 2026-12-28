# AGENTS.md — `@faststore/api`

> Inherits from [`/AGENTS.md`](../../AGENTS.md) (root). This file adds context specific to `@faststore/api`.

## Purpose

`@faststore/api` is the **GraphQL BFF (Back For Front)** abstraction. It serves as the data layer for FastStore projects and exposes only GraphQL interfaces, handling platform-specific integrations (currently VTEX).

## Tech

- GraphQL 16.11.0 + GraphQL Codegen
- TypeScript 5.9.3 (strict)
- Envelop (GraphQL plugin system)
- Vitest for unit + integration tests

## Key Directories

- `src/platforms/vtex/` — VTEX platform integration (most platform-specific code lives here)
- `src/platforms/vtex/typeDefs/` — `.graphql` SDL for the whole FastStore schema (types, queries, mutations), exported as `platformTypeDefs`
- `src/directives/` — GraphQL directives (auth, caching)
- `src/observability/` — observability hooks
- `src/__generated__/` — generated GraphQL schema and types (DO NOT edit)

## Key Files

- `codegen.yml` — GraphQL codegen configuration
- `src/__generated__/schema.ts` — generated GraphQL schema
- `src/index.ts` — public entry point

## GraphQL Conventions

### Naming

| Element              | Pattern                                | Example                                 |
| -------------------- | -------------------------------------- | --------------------------------------- |
| Query/mutation names | camelCase                              | `validateCart`, `subscribeToNewsletter` |
| Schema types         | `Store{Entity}` prefix                 | `StoreProduct`, `StoreCart`             |
| Pagination types     | `{Entity}Connection` / `{Entity}Edge`  | `ProductConnection`, `ProductEdge`      |
| Input types          | `I{Entity}` prefix                     | `IStoreCart`, `IPersonNewsletter`       |

### Workflow

1. Edit the `.graphql` files in `src/platforms/vtex/typeDefs/` (and the matching resolvers in `src/platforms/vtex/resolvers/`).
2. From the repository root, regenerate everything:

   ```bash
   pnpm turbo run generate --filter=@faststore/core
   ```

   Turbo runs `@faststore/api#generate`, builds the upstream packages (`@faststore/api` and its dependencies, then `@faststore/cli`), and finally runs `@faststore/core#generate`.

3. Check `src/__generated__/schema.ts` (this package) and `packages/core/@generated/` for the new types. Commit the regenerated files together with the `.graphql` change; do not commit new query strings without running this step.

What each `generate` script does:

- `@faststore/api`: `graphql-codegen --config codegen.yml`. Reads `src/**/*.graphql` and writes `src/__generated__/schema.ts`.
- `@faststore/core`: `gen-types` + `cache-graphql`, both through `@faststore/cli` (`node ../cli/bin/run ...`). `gen-types` merges `platformTypeDefs` with store extensions into `@generated/schema.graphql`, then runs GraphQL Codegen (client preset, config inline in `packages/cli/src/utils/generate-types.ts`) over `src/**/*.{ts,tsx}` into `@generated/`, including `persisted-documents.json` (operation hash to document). `cache-graphql` reads that file and writes the names of the cacheable queries to `@generated/cached-operations.json`; core sends those operations as `GET` and everything else as `POST` (`src/sdk/graphql/request.ts`). The CLI loads `platformTypeDefs` from the **built** `@faststore/api` (`dist/`), so rebuild `@faststore/api` after any SDL change, or core keeps generating from the old schema.

Manual alternative, when you want to run each step yourself:

```bash
# from the repository root; each step runs only if the previous one succeeded
(cd packages/api && pnpm generate) &&
  pnpm turbo run build --filter=@faststore/cli... &&
  (cd packages/core && pnpm generate)
```

Step 1 regenerates the api schema types, step 2 builds `@faststore/api` (and its deps) and `@faststore/cli`, and step 3 regenerates the core types and the persisted query files. Don't run step 3 after a failed step: it would succeed against the old `@faststore/api` build and look like the new schema was generated.

### Persisted documents

`gen-types` writes the persisted documents and `cache-graphql` derives the list of cacheable queries from them, both through `@faststore/cli` as part of `@faststore/core`'s `generate`. The CLI MUST be built before `@faststore/core`'s `generate` step runs (enforced by `turbo.json`: `@faststore/core#generate` depends on `@faststore/cli#build`).

## Build Pipeline

- `@faststore/api#build` depends on its own `generate` step (`turbo.json`).
- Built output is dual ESM/CJS via conditional `exports`.

## Tests

```bash
cd packages/api
pnpm test:unit    # unit tests
pnpm test:int     # integration tests
```

Unit tests verify resolvers and utilities in isolation. Integration tests exercise the full schema against fixtures/mocks.

## Platform Integration

- Most code is platform-agnostic.
- Platform-specific code lives in `src/platforms/vtex/`.
- New platforms (if added) should mirror the `vtex/` directory structure.

## Generated Files (DO NOT EDIT)

- `src/__generated__/` — schema and types
- `dist/` — build outputs

## Public Surface

`@faststore/api` MUST validate session/customer input on the server side before propagating to platform calls. Modifications to authentication, authorization or CSRF mechanisms require explicit approval — see root [Security & Data Handling](../../AGENTS.md).
