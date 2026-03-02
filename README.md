# gh-flow

GitHub automation CLI tools.

## Setup

```sh
pnpm install
```

Requires a GitHub token via `GITHUB_TOKEN` / `GH_TOKEN` env var, or has `gh` cli installed and logged(Recommend).

## Usage

### create-deployment-branch

Merges multiple source branches into a deployment target branch via the GitHub API.

```sh
pnpm create-deployment-branch -- \
  --target deploy/staging \
  --branches feat/a,feat/b,fix/c \
  --repo owner/repo \
  --base master
```

| Option       | Description                       | Default  |
| ------------ | --------------------------------- | -------- |
| `--target`   | Target branch name                | required |
| `--branches` | Comma-separated source branches   | required |
| `--repo`     | GitHub repository (`owner/repo`)  | required |
| `--base`     | Base branch to create target from | `master` |

## Development

```sh
pnpm test              # run tests
pnpm oxlint --type-aware --quiet  # lint
pnpm oxfmt --write .   # format
pnpm tsgo --noEmit     # type check
```
