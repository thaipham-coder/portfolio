# Branch protection for `main`

The `main` branch should only receive changes that passed CI. Configure this in the GitHub UI: **Settings → Branches → Branch protection rules → Add rule** for `main`.

## Required settings

- **Require status checks to pass before merging**: enable it and require the `check` job from the **CI** workflow. This is the status check name shown by the `CI / check` workflow job.
- **Require branches to be up to date before merging** (recommended) so the PR is validated against the latest `main`.
- **Do not allow force pushes** (`Allow force pushes` off).
- **Do not allow deletions** of `main`.

## Defense in depth

Branch protection is a second layer of safety, not the main gate. The primary deploy gate is the `workflow_run` trigger in `.github/workflows/deploy.yml`: production deploys only run after the **CI** workflow on `main` completes with `conclusion == 'success'`. If the Branch protection section is not available in the GitHub UI (or a required-check name cannot be found), it can be skipped without blocking the plan.

## Vercel setup

The deploy workflow runs in CI without a local `.vercel/project.json`, so it needs these repository settings (GitHub: **Settings → Secrets and variables → Actions**):

- Secret `VERCEL_TOKEN`.
- Variables `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` (copy them from `.vercel/project.json` after running `vercel link` locally, or from the Vercel project settings). Without them the Vercel CLI cannot tell which project to deploy.

## Notes

- This repository uses the **SHA-256** Git object format. Some older GitHub features and third-party tools do not support SHA-256 repositories; branch protection is not affected, but keep it in mind when enabling other integrations.
- Disable **auto-deploy** of the Vercel Git integration (Project → Settings → Git → Production Branch auto-deploy, or "Ignored Build Step") so Vercel does not deploy on every push while CI is red. Let the `deploy.yml` workflow be the only path to production.
