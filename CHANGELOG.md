# Changelog

All notable changes to `@runplane/runplane-sdk` will be documented in this file.

## [1.5.0] - 2026-12-18

### Added

- `npx @runplane/runplane-sdk demo production`: an on-call agent restarts a service (runs), deploys to production (waits for a person) and tries to truncate the users table (blocked).
- `npx @runplane/runplane-sdk demo accounts`: a support agent replies to a customer (runs), resets a password (waits) and tries to export every customer (blocked).
- `demo` with no argument (or `demo money`) is unchanged.

No changes to the SDK API.

## [1.4.0] - 2026-12-18

### Added

- `npx @runplane/runplane-sdk demo`: a support agent works through three tickets ($50 refund, $800 refund, a $15,000 transfer to a new account) and shows what Runplane allows, holds for approval and blocks. Without an API key it uses the public playground (dry run, no sign-up). With `RUNPLANE_API_KEY` it uses your account, and a held action waits until you approve or deny it. Nothing real is refunded or sent.

No changes to the SDK API.

## [1.3.1] - 2026-12-16

- Published from the public repository github.com/runplane-ai/runplane-sdk with npm provenance. No code changes from 1.3.0.

## [1.3.0] - 2026-12-16

### Safer fail-open

`failMode: "open"` now means only one thing: when Runplane cannot be reached (network error, timeout, 5xx), the action may run. It no longer turns a refusal or a missing approval into a run.

### Changed

- **A refused request never runs.** A 4xx answer from the Guard API (invalid key, invalid input, quota, idempotency conflict) is treated as BLOCK in every fail mode. Before, with `failMode: "open"`, these ran the action.
- **An approval nobody gave never runs.** When an approval times out, `guard()` throws `TIMEOUT` in every fail mode. Before, with `failMode: "open"`, the action ran after the timeout.
- **A refused approval check stops at once.** If polling an approval returns a 4xx (other than 408 or 429), `guard()` throws `UNKNOWN` instead of waiting out the timeout. `ApprovalStatus` gains `"error"`.

### Upgrade notes

No API changes. If you relied on fail-open to run actions after an approval timeout, that action now needs a person to approve it, or a policy that allows it.

## [1.2.0] - 2026-04-14

### Gateway-First Architecture Alignment

This release aligns the SDK with Runplane's Gateway-first architecture. No breaking changes. All existing integrations remain compatible.

### Changed

- **Primary endpoint**: SDK now uses `/api/v1/guard` instead of `/api/decide`
- **Approval polling**: Now uses `approvalId` returned in the Guard response
- **Approval endpoint**: Polls `/api/v1/approvals/{approvalId}` instead of legacy endpoint
- **Error messages**: Clearer messages for approval timeouts and denials
  - Timeout errors now include the actual timeout duration
  - Denied errors now include the approver name when available
- **Documentation**: README updated to reflect Gateway-first architecture

### Added

- `approvalId` field in `DecideResponse` type
- Explicit validation for missing `approvalId` on `REQUIRE_APPROVAL` decisions
- Better error context in `ShieldError` messages

### Compatibility

**No breaking changes to public API.**

- `guard()` method signature unchanged
- `decide()` method signature unchanged
- `ShieldError` codes unchanged
- Configuration options unchanged

Existing code using `guard()` continues to work without modification.

### Migration

No code changes required. The SDK automatically uses the new Gateway endpoints.

If you were calling `/api/decide` directly (bypassing the SDK), update your integration to use `/api/v1/guard`. See [Migration Guide](https://runplane.ai/docs/migration).

### Deprecation

- `/api/decide` is deprecated but remains functional for backward compatibility
- Direct usage of legacy endpoints is discouraged

---

## [1.0.3] - 2026-03-01

### Fixed

- Approval polling edge case handling
- Type export improvements

## [1.0.2] - 2026-02-15

### Fixed

- Network timeout handling improvements

## [1.0.1] - 2026-02-01

### Fixed

- TypeScript type definitions

## [1.0.0] - 2026-01-15

### Added

- Initial release
- `Shield` class with `guard()` and `decide()` methods
- Approval polling with exponential backoff
- Fail-open and fail-closed modes
- `ShieldError` for typed error handling## 1.3.1

- Published from this public repository with npm provenance. No code changes from 1.3.0.


