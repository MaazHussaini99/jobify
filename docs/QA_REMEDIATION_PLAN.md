# QA Remediation Plan

Sources: "Comprehensive QA Bug Report & Testing Summary" (report A) and "Website QA retest report, December 2026" (report B).
Reviewed against `main` at `d100edf`, the commit currently deployed on Amplify app `deya3bhyyoz7n` and served at nextonnect.com (React app, `src/`).

The separate Next.js site in `nextonnect-website/` is not what nextonnect.com serves. It repeats several content defects (marked below), so fix those too if that site is going live.

Legend: Verified = confirmed in code. Likely = consistent with the code but needs a check in AWS. Unverified = could not confirm.

---

## 1. Findings that matter beyond the reports

| # | Finding | Evidence |
|---|---|---|
| F1 | The contact form does not send anything. The "Thank You" message is shown after a 1 second `setTimeout`. Visitor messages are lost. | `src/pages/Nextonnect/ContactPage.tsx` `handleSubmit` |
| F2 | The Jobs and Talent failures are most likely an expired AppSync API key. The key is set to expire after 7 days, the last Amplify backend deploy was 2026-03-28, and both pages read as signed-out users with `authMode: 'apiKey'`. | `amplify/backend/amplify-meta.json` (`apiKeyExpirationDays: 7`), `JobList.tsx:60`, `ProfessionalSearch.tsx:56`. The local key is rejected with `UnauthorizedException`, but the deployed key could not be checked because the `amplify-dev` IAM user lacks `appsync:*`. |
| F3 | Cognito does not prevent user-existence errors, which explains "User does not exist". | `PreventUserExistenceErrors` is unset on the web client. `AuthContext` also shows `err.message` verbatim. |

---

## 2. Defect register (deduplicated)

Priority: P0 fix now, P1 next release, P2 cleanup. Report IDs: A = report A, D/U/S = report B.

### P0

| ID | Defect | Reports | Status | Root cause | Fix |
|---|---|---|---|---|---|
| P0-1 | Find Jobs: "Failed to load jobs"; filters and pagination appear dead | A, D01 | Likely | See F2. Controls are unresponsive because the list is empty after the error. | Re-run the Amplify push to renew the key, or replace the 7 day key with a longer expiry (max 365 days) and calendar a renewal. Better: use Cognito identity pool unauthenticated access for public reads, so nothing expires. Then retest with seeded jobs. |
| P0-2 | Find Talent: "Failed to load professionals" | A, D02 | Likely | Same as P0-1. | Same as P0-1. See also the product decision in section 4, Q2. |
| P0-3 | Contact form messages are never delivered | F1 (not in reports) | Verified | Simulated submit. | Wire the form to a real endpoint (AppSync mutation plus SES, or a Lambda behind API Gateway). Show an error state on failure. Until then, hide the form or show the email address only. |
| P0-4 | Account enumeration: "User does not exist." on sign-in and reset | A, S01 | Verified | Cognito setting and raw error display. | Enable `PreventUserExistenceErrors` on the user pool client (through an Amplify auth override, since `update-user-pool-client` resets omitted fields). In `AuthContext`, map errors to fixed messages: sign-in gets "Incorrect email or password", reset gets "If an account exists, we sent a code". Always advance the reset flow to the code screen. |
| P0-5 | Raw Cognito error leak: "Username/client id combination not found." | A | Verified | `setError(err.message)` in `AuthContext.tsx` (lines 126, 145, 202, 224, 255, 273). | Replace with an error mapper that returns known friendly messages and a generic fallback. Log the original with `console.error` only. |

### P1

| ID | Defect | Reports | Status | Root cause | Fix |
|---|---|---|---|---|---|
| P1-1 | Resend Code does nothing | D03 | Verified | The button in `ConfirmSignUp.tsx:86` has no `onClick`. | Call `resendSignUpCode` with the email from router state. Show "Code sent" or an error, and add a 30 second cooldown. |
| P1-2 | Call Us button does nothing; email and phone not clickable | D05 | Verified | `Hero.tsx` renders every CTA as a react-router `<Link>`, which cannot open `tel:`. Contact details are plain text. | In `Hero`, render an `<a href>` when `ctaLink` starts with `tel:` or `mailto:`. Wrap the contact page email and phone in `mailto:` and `tel:` links. |
| P1-3 | Empty contact submit gives no visible feedback | D04 | Likely | The form relies on browser `required` bubbles. The page scrolls up and the bubble is not seen. | Add `noValidate`, validate in code, show inline errors and focus the first invalid field. Combine with P0-3. |
| P1-4 | Footer LinkedIn goes to a personal feed, not the company page | D06 | Verified | The link is the bare `https://linkedin.com` (`Nextonnect/layout/Footer.tsx:106`, `Layout/Footer.tsx:61`). The tester's screenshot shows their own feed, where the company ID is `109815811`. The nextonnect-website footer uses `href="#"`. | Set the company page URL. `https://www.linkedin.com/company/109815811` should work. Confirm the vanity URL with the owner. |
| P1-5 | Invalid phone number 826-255-8238 | A | Verified (area code is not in service) | Hard-coded in `ContactPage.tsx` (lines 58, 213) and `Footer.tsx:103`. In `nextonnect-website`: `app/contact/page.tsx`, `components/layout/Footer.tsx`. | Get the real number from the business. Put it in one constant and use it everywhere, including the `tel:` link. |

### P2

| ID | Defect | Reports | Status | Fix |
|---|---|---|---|---|
| P2-1 | Stale auth error persists across views and blank submits | A, D08 | Verified (error clears only on input change) | Call `clearError()` on mount of each auth screen and at the start of each submit. |
| P2-2 | Sign-up clears fields after an invalid email | U01 | Verified as reported, cause not found | Trace the `SignUp` flow. Keep non-sensitive values after validation failure. |
| P2-3 | Last Name input overflows the sign-up card | D07 | Unverified (`.form-row` in `Auth.css` is a 2 column grid) | Add `min-width: 0` to the grid children and `box-sizing: border-box` on inputs. Check at narrow widths. |
| P2-4 | "Semi Conductor" should be "Semiconductor" | A | Verified | `pages/Nextonnect/HomePage.tsx:45`. Also `nextonnect-website/app/page.tsx:90`. |
| P2-5 | "your companies success" should be "your company's success.", and add the final period | A | Verified | `HomePage.tsx:19`. Also `nextonnect-website/app/page.tsx:16`, `app/technology/page.tsx:36`, `content/technology/overview.md:16`. |
| P2-6 | Uneven 4+2 card grid on `/talent` and `/compliance` | A | Likely | Both use `repeat(auto-fit, minmax(280px, 1fr))`. Use `repeat(3, 1fr)` on desktop with a 2 then 1 column breakpoint, or center the last row. |
| P2-7 | Compliance card button is orange while the others are blue | A | Verified | The home page marks Compliance and Training as `color: 'yellow'`. Decide whether this is intentional. If not, use one color for all service cards. |
| P2-8 | Send Message button looks detached from the form | A | Unverified | Check the contact layout in a browser. The button is inside the form at full width. |
| P2-9 | "Nextonnect" logo typo | A | Not reproducible | The code and the LinkedIn page both spell it "Nextonnect". Ask the tester what spelling they expect. Close if it is a false positive. |

---

## 3. Suggested order of work

1. P0-1 and P0-2: renew or replace the API key, then confirm the pages load. About 30 minutes, mostly AWS access.
2. P0-4 and P0-5: auth error mapping and Cognito setting. A small code change plus one backend change.
3. P0-3 and P1-3: contact form backend and validation. This is the biggest item and needs a decision on where messages go.
4. P1-1, P1-2, P1-4, P1-5: small frontend fixes.
5. P2 items in one cleanup PR.

All of this goes into `main` through PRs. Amplify builds `main` automatically, and the build also runs `amplifyPush`, so backend changes (API key, auth override) deploy with the same merge.

## 4. Open questions for the owner

- Q1. What is the correct company phone number, and which LinkedIn company URL should the footer use?
- Q2. Should Jobs and Talent be visible to signed-out visitors? If yes, the public read path must not depend on an expiring key (P0-1). The latest commit hides professional names for signed-out users, which suggests partial public access is wanted.
- Q3. Where should contact form messages go (email address, ticketing, or a stored record)?
- Q4. Is `nextonnect-website/` (Next.js, Vercel and Decap CMS docs) meant to replace the CRA site? Right now it is not deployed, so it only needs the content fixes if it will be.

## 5. Access gaps

- The `nextonnect-amplify` profile (IAM user `amplify-dev`) cannot call AppSync or read the user pool. It was enough for Amplify hosting status. To confirm F2 and apply P0-4, someone needs `appsync:ListApiKeys` and `cognito-idp:DescribeUserPoolClient`, or the Amplify console.

## 6. Retest checklist

- Jobs and Talent load with seeded data, and search, filters and pagination work.
- Unknown email on sign-in and reset gives the same message as a known email.
- No raw Cognito text appears anywhere in the UI.
- A contact submission arrives in the chosen inbox. An empty submit shows inline errors.
- Resend Code sends an email and shows feedback.
- Call Us opens the dialer. Email and phone are clickable.
- Footer LinkedIn opens the company page.
- Copy fixes (Semiconductor, company's success.) are visible on the live site.
