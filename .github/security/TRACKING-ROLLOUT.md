# Tracking security rollout

This is a reviewed server reference, not a deployed Apps Script. Use a test copy and mocked records only. Never copy the live sheet, script property values, OAuth credentials, or citizen data into GitHub.

1. Preserve the active Apps Script deployment version. Apply the replacement tracking function from tracking-guard.gs to a working copy, retaining its existing submission, visit, and report handlers and normalizer.
2. Run the isolated tests. Initially keep OFFICE_TRACK_REQUIRE_CHALLENGE absent/false. The reference then validates every supplied token and still supports cached legacy clients with enhanced rate limits.
3. Publish the backwards-compatible backend version through the existing deployment ID. Verify the deployed version and service without inserting any records.
4. Independently approve and publish the tracking frontend PR. Confirm Turnstile loads on mobile/desktop. Wait for old client caches to expire before enabling OFFICE_TRACK_REQUIRE_CHALLENGE=true. Verify with an authorized test fixture, not real citizen data, and check operational metrics.
5. Keep the previous version and a controlled rollback route. If legitimate tracking stops, revert the flag first rather than touch complaint data. The normal complaint submission remains independent.

Limits are deliberately modest initial values and should be reviewed against real aggregate traffic. Apps Script CacheService is best-effort; rate limits are defense in depth, not a durable record or an authorization check. The matching phone and reference still have to be exact. Never treat an old frontend redirect as proof a server action is disabled.
