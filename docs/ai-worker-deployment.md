# AI Worker deployment

The two sites currently share one Cloudflare Worker: `github-trending.offddo.workers.dev`. The Worker source in this repository is a backward-compatible combined version. It supports both the original GitHub Trending request flow and the Power Electronics Radar 8-hour session flow.

## Deploy the shared Worker update

1. Open Cloudflare Dashboard → **Workers & Pages**.
2. Select the existing **github-trending** Worker. This is intentional: both sites share it.
3. Open **Edit code / Quick edit**.
4. Replace the Worker source with this repository's `worker.js`, then save and deploy.
5. Keep the existing runtime configuration:
   - Secret `DEEPSEEK_API_KEY`
   - Secret `TURNSTILE_SECRET`
   - Rate Limiting binding `AI_RATE_LIMITER`
6. Do not add secrets to either GitHub repository. The Worker uses the existing `TURNSTILE_SECRET` as the HMAC signing key; no additional secret is required.

## Supported request flows

- **GitHub Trending (legacy-compatible):** `POST /` with `messages` and a one-time `turnstileToken`. Its existing per-request verification behavior remains supported.
- **Power Electronics Radar:** `POST /session` with a one-time `turnstileToken`; the Worker returns a signed session token valid for 8 hours. Subsequent `POST /` AI requests use `Authorization: Bearer <sessionToken>` and do not need another Turnstile challenge during that session.

CORS and Turnstile hostname checks remain restricted to `https://offddo.github.io`. If either site moves to a different hostname, review `ALLOWED_ORIGIN` and `EXPECTED_HOSTNAME` in `worker.js` and the Turnstile widget's allowed hostnames.

## Deployment and acceptance checks

The frontend and Worker changes must both be deployed. After deploying the Worker, verify:
1. GitHub Trending AI requests still succeed with its existing Turnstile flow.
2. Power Electronics Radar requires one Turnstile challenge to establish a session.
3. A second project summary in the same browser tab does not show another challenge.
4. Refreshing the same tab reuses the session until it expires (8 hours).
5. An expired or invalid session prompts for verification again.
