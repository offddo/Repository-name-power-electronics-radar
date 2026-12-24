# AI Worker deployment

The project radar frontend now uses a short-lived signed session after Turnstile verification. The session lasts 8 hours and is kept in the current browser tab's session storage. Cached summaries still load without a network request.

## Deploy the Worker update

1. Open Cloudflare Dashboard → **Workers & Pages**.
2. Select the **dedicated Worker used by Power Electronics Radar** (do not update the GitHub Trending Worker unless both sites intentionally share that service).
3. Open **Edit code / Quick edit**.
4. Replace the Worker source with the repository's `worker.js`, then save and deploy.
5. Keep the existing runtime configuration:
   - Secret `DEEPSEEK_API_KEY`
   - Secret `TURNSTILE_SECRET`
   - Rate Limiting binding `AI_RATE_LIMITER`
6. Do not add secrets to this GitHub repository. The Worker uses the existing `TURNSTILE_SECRET` as the HMAC signing key; no additional secret is required.

The Worker accepts:
- `POST /` with `Authorization: Bearer <sessionToken>` and the AI messages.
- `POST /session` with a one-time `turnstileToken`; returns a signed session token valid for 8 hours.

CORS and Turnstile hostname checks are restricted to `https://offddo.github.io`. If the site is moved to a different hostname, update `ALLOWED_ORIGIN` and `EXPECTED_HOSTNAME` in `worker.js` and the Turnstile widget's allowed hostnames.

## Compatibility note

The new frontend and Worker must be deployed together. An old Worker that only accepts `turnstileToken` on every AI request will reject the new session flow (typically HTTP 401/403). Keep the old Worker deployed until the replacement source is ready, then deploy the new Worker and verify one Turnstile challenge followed by multiple project summaries in the same tab.
