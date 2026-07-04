# Contributing

This is a monorepo managed with pnpm workspaces.

## Setup

Clone the repo, then:

```bash
# Install dependencies
pnpm install

# Build all packages
pnpm build

# Run tests
pnpm test

# Type check
pnpm typecheck
```

## Commit Convention

This project uses [Conventional Commits](https://www.conventionalcommits.org/) enforced by commitlint. Commit messages must follow this format:

```
<type>(<scope>): <subject>
```

**Types**: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`

**Scope** (optional) specifies the place of the change, e.g. `feat(core)`, `fix(react-router)`.

**Subject** uses the imperative, present tense ("change" not "changed"), isn't capitalized, and has no trailing period.

**Examples**:
- `feat(core): add dark mode toggle functionality`
- `fix(react-router): resolve theme flashing on page load`
- `docs: update installation instructions`

### Bypassing hooks (not recommended)

```bash
git commit --no-verify -m "your message"
```

This skips commit-msg validation and is not recommended, as it bypasses quality checks.

## Git Hooks

This project uses [Husky](https://typicode.github.io/husky/) to enforce quality standards:

- **Pre-commit**: Runs tests to ensure code quality
- **Commit-msg**: Validates commit message format
- **Pre-push**: Runs tests before pushing to remote

## Publishing

This project uses [Changesets](https://github.com/changesets/changesets) for version management and publishing.

### When developing a feature/fix

```bash
# In your feature branch
# 1. Make your code changes
# 2. Create a changeset describing the change
pnpm changeset
# 3. Commit both your code AND the changeset file
git add .
git commit -m "feat: your feature"
```

### When ready to release

```bash
# After merging feature branches to main
# 1. Version packages (reads all pending changesets, bumps versions, updates CHANGELOGs)
pnpm version-packages

# 2. Commit the version changes
git add .
git commit -m "chore: release packages"

# 3. Publish to npm
pnpm release

# 4. Push to git
git push
```