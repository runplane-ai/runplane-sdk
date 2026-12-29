# @runplane/runplane-sdk

**Approve or block an AI agent's actions before they run.** Before a refund, a delete or a deploy, your agent asks Runplane. A policy looks at the action and its arguments (amount, target, environment, recipient) and answers `ALLOW`, `BLOCK` or `REQUIRE_APPROVAL`.

- **Limits across actions:** hold refunds once an agent passes $2,000 a day, not only when one refund is large
- **Human approval** in Slack or the dashboard, for the few actions that need it
- **Shadow mode:** connect an agent, block nothing, and see what your rules would have stopped
- **Works without this SDK:** [REST API](https://runplane.ai/api-reference) from any language, or the [MCP gateway](#mcp-gateway)

This SDK is a thin TypeScript wrapper over the Guard API. Decisions are made by the hosted Runplane service.

[Playground, no sign-up](https://runplane.ai/playground) · [How to control AI agents](https://runplane.ai/ai-agent-control) · [Policy packs](https://github.com/runplane-ai/runplane-sdk/tree/main/policies)

## Try it in 30 seconds

```bash
npx @runplane/runplane-sdk demo
```

A support agent works through three tickets: a $50 refund runs, an $800 refund waits for a person, and a $15,000 transfer to a new account is blocked. No sign-up, and nothing real is refunded or sent. Set `RUNPLANE_API_KEY` to run it against your own account, where the $800 refund waits for your approval in the dashboard or Slack.

Two more scenarios:

```bash
npx @runplane/runplane-sdk demo production   # restart runs, deploy waits, TRUNCATE users is blocked
npx @runplane/runplane-sdk demo accounts     # reply runs, password reset waits, export of all customers is blocked
```

## Core Concept

Runplane does not execute actions. Runplane decides whether actions are allowed to execute.

Every action is stopped and must receive a decision before it runs:

| Decision | Behavior |
|----------|----------|
| `ALLOW` | Execution proceeds immediately |
| `BLOCK` | Execution is stopped |
| `REQUIRE_APPROVAL` | Execution is paused until a human approves or denies |

Runplane decides on the actions you send it. Keep raw credentials away from the agent, so it cannot call the API around the check.

## Installation

```bash
npm install @runplane/runplane-sdk
```

## Quick Start

```typescript
import { Shield } from "@runplane/runplane-sdk";

const shield = new Shield({
  baseUrl: "https://runplane.ai",
  apiKey: process.env.RUNPLANE_API_KEY!,
});

// Guard an action before execution
const result = await shield.guard(
  "delete_record",           // action type
  "users-database",          // target system
  { recordId: "user_123" },  // context
  async () => {
    // This only runs if Runplane returns ALLOW
    // or if approval is granted for REQUIRE_APPROVAL
    await db.deleteUser("user_123");
    return { deleted: true };
  }
);
```

## What Happens

### ALLOW
The callback executes immediately. Runplane determined the action is safe.

### BLOCK
The callback never runs. A `ShieldError` is thrown with code `"BLOCKED"`.

```typescript
try {
  await shield.guard("dangerous_action", "production", {}, async () => {
    // Never executes
  });
} catch (err) {
  if (err instanceof ShieldError && err.code === "BLOCKED") {
    console.log("Action blocked:", err.message);
  }
}
```

### REQUIRE_APPROVAL
The SDK automatically waits for human approval:

1. SDK receives `approvalId` from the Guard API
2. SDK polls `/api/v1/approvals/{approvalId}` until resolved
3. If approved: callback executes
4. If denied: `ShieldError` thrown with code `"DENIED"`
5. If nobody approves before the timeout: `ShieldError` thrown with code `"TIMEOUT"` (in every fail mode)

## Configuration

```typescript
const shield = new Shield({
  baseUrl: "https://runplane.ai",
  apiKey: process.env.RUNPLANE_API_KEY!,
  
  // Request timeout (default: 3000ms)
  timeoutMs: 3000,
  
  // Fail mode: "closed" (block on error) or "open" (allow on error)
  failMode: "closed",
  
  // Approval polling timeout (default: 300000ms / 5 minutes)
  approvalTimeoutMs: 300000,
  
  // Initial polling interval (default: 2000ms, exponential backoff applied)
  approvalPollIntervalMs: 2000,
});
```

## Approval Flow

When Runplane returns `REQUIRE_APPROVAL`:

```
SDK                                   Guard API                              Human
 |                                       |                                    |
 |-- POST https://runplane.ai/api/v1/guard -->                                |
 |<-- { decision: REQUIRE_APPROVAL, approvalId: "..." } --                    |
 |                                       |                                    |
 |-- GET https://runplane.ai/api/v1/approvals/{approvalId} (poll) ----------->|
 |<-- { status: "pending" } -------------|                                    |
 |                                       |                                    |
 |          ... (waiting, polling with backoff) ...                           |
 |                                       |                                    |
 |                                       |<-- Approve/Deny -------------------|
 |                                       |                                    |
 |-- GET https://runplane.ai/api/v1/approvals/{approvalId} (poll) ----------->|
 |<-- { status: "approved" } ------------|                                    |
 |                                       |                                    |
 |-- Execute callback ---------------->                                       |
```

## Architecture

Runplane uses a Gateway-first architecture:

- **Guard API** (`https://runplane.ai/api/v1/guard`) is the primary decision endpoint
- **Approvals API** (`https://runplane.ai/api/v1/approvals/{approvalId}`) for polling approval status
- **SDK is optional** - you can call the API directly
- **The API is the control point** - all decisions happen in the Gateway

All decisions are made server-side via Runplane's Guard API (`https://runplane.ai/api/v1/guard`). The SDK routes execution through the Guard API and enforces the result.

The SDK is a convenience wrapper. If you prefer direct API calls:

```bash
curl -X POST https://runplane.ai/api/v1/guard \
  -H "Authorization: Bearer $RUNPLANE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "action": {
      "type": "delete_record",
      "target": "users-database",
      "context": { "recordId": "user_123" }
    }
  }'
```

## MCP Gateway

If your agent uses remote MCP servers, no code is needed.

1. On the agent's page in the dashboard, add the server's exact URL under **Allowed MCP servers**. The gateway refuses every other server, and an agent with an empty list cannot use it.
2. Under **Connect Tools**, import the server's tools. Unknown tools are blocked by default.
3. Point the client at the gateway, with the same server URL in `upstream`:

```json
{
  "mcpServers": {
    "github-guarded": {
      "type": "http",
      "url": "https://runplane.ai/api/mcp?upstream=https://api.githubcopilot.com/mcp/",
      "headers": {
        "Authorization": "Bearer ${RUNPLANE_AGENT_KEY}",
        "X-Upstream-Authorization": "Bearer ${GITHUB_TOKEN}"
      }
    }
  }
}
```

Every `tools/call` is checked before it reaches the server. The upstream must use https on a public hostname; local stdio servers are not supported. [Setup guide](https://runplane.ai/sdk-integrations/mcp)

## Policy Packs

[`policies/`](https://github.com/runplane-ai/runplane-sdk/tree/main/policies) holds ready-made rules for payments, production changes and customer support, as plain JSON you can copy and change.

## Error Handling

### ShieldError

All SDK errors are thrown as `ShieldError` with a `code` property:

| Code | Meaning |
|------|---------|
| `BLOCKED` | Action was blocked by policy |
| `DENIED` | Human approver denied the action |
| `TIMEOUT` | Approval polling timed out |
| `NETWORK_ERROR` | Network or API failure |
| `UNKNOWN` | Unexpected error |

```typescript
import { Shield, ShieldError } from "@runplane/runplane-sdk";

try {
  await shield.guard("action", "target", {}, async () => {
    // ...
  });
} catch (err) {
  if (err instanceof ShieldError) {
    switch (err.code) {
      case "BLOCKED":
        console.log("Policy blocked this action");
        break;
      case "DENIED":
        console.log("Approver denied:", err.message);
        break;
      case "TIMEOUT":
        console.log("Approval timed out");
        break;
    }
  }
}
```

### Fail-Closed Behavior

By default, the SDK uses `failMode: "closed"`:

- Network errors, timeouts and 5xx answers result in `BLOCK`
- Missing `approvalId` throws an error
- Approval timeout results in `BLOCK`

`failMode: "open"` (use with caution) lets the action run only when Runplane cannot be reached (network error, timeout, 5xx). It never applies to:

- a refused request (4xx: invalid key, invalid input, quota): always `BLOCK`
- an approval nobody gave: always `TIMEOUT`

## API Reference

### `guard<T>(actionType, target, context, fn): Promise<T>`

Guard an action before execution.

| Parameter | Type | Description |
|-----------|------|-------------|
| `actionType` | `string` | Canonical action name (e.g., `"delete_record"`) |
| `target` | `string` | Target system identifier |
| `context` | `Record<string, unknown> \| null` | Additional context for policy evaluation |
| `fn` | `() => Promise<T>` | Callback to execute if allowed |

### `decide(req): Promise<DecideResponse>`

Request a decision without executing a callback.

```typescript
const response = await shield.decide({
  actionType: "transfer_funds",
  target: "banking-api",
  context: { amount: 50000 },
});

if (response.decision === "ALLOW") {
  // Proceed with action
}
```

### `pollApproval(approvalId): Promise<ApprovalPollResponse>`

Poll for approval status. Used internally by `guard()`, but available for custom flows.

## What's New in v1.2.0

### Internal Improvements

- SDK now uses `/api/v1/guard` instead of `/api/decide`
- Approval polling now uses `approvalId` (returned in response)
- Improved error messages for timeouts and denials
- SDK is now explicitly a wrapper over the Gateway

### Compatibility

**Fully backward compatible.** No code changes required.

The `guard()` method signature is unchanged. Existing code continues to work.

### Deprecation Notice

The legacy `/api/decide` endpoint is deprecated but remains functional for backward compatibility. New integrations should use `/api/v1/guard` directly or via this SDK.

## License

MIT
