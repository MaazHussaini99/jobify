---
inclusion: always
---

# Environments and release workflow

All fixes go to staging first. Production changes only by merging `staging` into `main` after staging is verified.

## Environments

| | Production | Staging |
|---|---|---|
| Git branch | `main` | `staging` |
| URL | https://nextonnect.com, https://www.nextonnect.com | https://stage.nextonnect.com (basic auth) |
| Amplify backend env | `dev` (the name is historical; it is production) | `staging` |
| Branch env var | `USER_BRANCH=dev` | `USER_BRANCH=staging` |
| Data | Real users and data | Test data only |

- Amplify app: `jobify`, app ID `deya3bhyyoz7n`, AWS account `532874607103`, region `us-east-2`.
- Both branches auto-build on push. `amplify.yml` runs `amplifyPush --simple` (backend) then `npm run build` (frontend), so backend changes deploy with the merge.
- Staging basic auth credentials live in `~/.nextonnect/staging-basic-auth.txt` on the owner's machine. Never print, commit, or paste them.

## Workflow for every fix

1. Start from an up-to-date `staging`: `git checkout staging && git pull`.
2. Create a branch: `fix/<short-name>` (or `feat/<short-name>`).
3. Make the change. Run `npx tsc --noEmit -p .` and `npm run build`; both must pass, and the build must not report warnings in files you changed. (`CI=true` fails on 15 existing lint warnings in untouched files, so do not use it as the gate. Amplify builds without it.)
4. Open a PR into `staging`. If `gh` is not authenticated, push the fix branch and merge it into `staging` locally with `git merge --no-ff`, so each fix stays a separate, revertable merge. Pushing `staging` triggers the staging build.
5. Watch the build: `aws amplify list-jobs --app-id deya3bhyyoz7n --branch-name staging --max-results 1 --profile nextonnect-amplify --region us-east-2`.
6. Verify on https://stage.nextonnect.com against the relevant item in `docs/QA_REMEDIATION_PLAN.md`. Report what was checked and how.
7. Only when the user confirms staging is good: open a PR from `staging` into `main` and merge. Then confirm the `main` build succeeded and nextonnect.com returns 200.

Rules:
- Never push or commit directly to `main`.
- Never merge to `main` without explicit user approval.
- One fix per branch where practical, so a bad change can be reverted alone.
- Keep `staging` and `main` in sync: after a release, `main` should equal `staging`. Do not let `main`-only commits exist; if a hotfix lands on `main`, merge `main` back into `staging`.

## Amplify CLI rules (Gen 1, CLI 14.x)

- The CLI ignores `AWS_PROFILE`. It uses the profile mapped per env in `amplify/.config/local-aws-info.json`. Both envs must map to `nextonnect-amplify`. The `default` profile is a different AWS account (`641590872471`); never deploy with it.
- Check the current env before any CLI command: `amplify env list` (the `*` marks the active one). Keep local development on `staging`.
- Do not run `amplify push` against `dev` from a laptop. Production backend changes deploy only through the `main` build.
- Running `amplify push` locally against `staging` is acceptable for backend experiments, but the result must still be committed and pushed to `staging`.
- After `amplify push` or `amplify pull`, delete any generated `src/graphql/queries.js`, `mutations.js`, `subscriptions.js`. The app uses hand-written `.ts` files, and CRA resolves `.js` first, which silently replaces them. Revert `src/graphql/schema.json` unless the schema changed.
- Do not commit CLI-only reformatting of `*-cloudformation-template.json` (Description rewrites, whitespace).
- `src/aws-exports.js` and `src/amplifyconfiguration.json` are git-ignored and point at whichever env is checked out locally.
- Do not run a local `amplify push` while an Amplify CI build for the same env is running; both update the same stack and the second fails. Check `aws amplify list-jobs ... --branch-name staging` first.
- A local push may end with an empty `🛑` error after "Generated GraphQL operations". That is the Amplify Studio UI sync, which `amplify-dev` cannot call. The deploy has already finished; confirm the stack is `UPDATE_COMPLETE`, then run `amplify env checkout staging` to regenerate the frontend config.
- Change API auth modes with `amplify update api --headless` (JSON on stdin), not by hand-editing `cli-inputs.json`; hand edits leave `amplify-meta.json` stale.
- A function added by hand (folder + `backend-config.json` entry) is ignored until `amplify env checkout <env>` rebuilds `amplify-meta.json`. Run that, check `amplify status` shows `Create`, then push.
- New Lambdas use `nodejs22.x`. `resumeParser` and `adminUserManager` are still on the deprecated `nodejs18.x` and should be upgraded.
- Public (signed-out) reads use the identity pool guest role (`authMode: 'identityPool'`, schema `provider: iam`). There is no API key; do not add one back.

## Lambda dependencies

- `amplify/backend/function/*/src/package-lock.json` must be committed. Recent AWS SDK releases on npm depend on unpublished versions, so unpinned installs fail packaging.
- To update a function's deps, regenerate the lock with `npm install --omit=dev --before=<recent date>`, then confirm `npm ci --omit=dev` succeeds and the module loads.

## AWS access

- Use `--profile nextonnect-amplify --region us-east-2` for AWS CLI calls.
- CI builds run as the Amplify service role `jobify-amplify`, not as `amplify-dev`. A backend change that passed a local push can still fail in CI if the role lacks a permission, so watch the first CI build after any backend change. Both the role and the user carry the inline policy `AmplifyCognitoIdentityTagging` (`cognito-identity:ListTagsForResource`, `UntagResource`), which CloudFormation needs to update the identity pool.
- The `amplify-dev` IAM user has `AdministratorAccess-Amplify` plus that inline policy. It cannot read AppSync, Lambda, IAM, or Route 53 directly; those work only through CloudFormation. Domain changes must be done by an admin in the console.
- Ask before deleting AWS resources or changing anything that affects production (domain association, `main` branch settings, `dev` backend).

## Known gaps

- Bedrock (resume parsing) is not working on staging. The `resumeParser` role already allows `bedrock:InvokeModel`; account `532874607103` still needs Claude 3 Haiku model access in `us-east-1`. Production uses access keys from another account (`641590872471`) stored as function parameters; those keys were exposed and must be rotated.
- Contact form email (`contactFormHandler`) needs the `nextonnect.com` domain verified in SES `us-east-2`. Until then sends fail and the form shows an error with the email address. While SES is in sandbox, only verified addresses can receive; `admin@nextonnect.com` qualifies once the domain is verified.
- Staging tables start empty; seed data before testing listing pages.
- The defect backlog and priorities are in `docs/QA_REMEDIATION_PLAN.md`.
