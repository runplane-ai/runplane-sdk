import { describe, it, expect, vi, beforeEach } from "vitest"
import { Shield, ShieldError } from "./index"

const ok = (body: unknown) => ({ ok: true, status: 200, json: () => Promise.resolve(body) })
const fail = (status: number) => ({ ok: false, status, statusText: "x", json: () => Promise.resolve({ error: "e" }) })

describe("fail-open safety", () => {
  let fetchMock: ReturnType<typeof vi.fn>
  beforeEach(() => { fetchMock = vi.fn(); globalThis.fetch = fetchMock as unknown as typeof fetch })
  const shield = (failMode: "open" | "closed" = "open") =>
    new Shield({ baseUrl: "https://runplane.test", apiKey: "k", failMode, approvalPollIntervalMs: 5, approvalTimeoutMs: 40 })

  it("a refused request (4xx) never runs the action, even fail-open", async () => {
    for (const status of [400, 401, 403, 409, 429]) {
      fetchMock.mockResolvedValueOnce(fail(status))
      const run = vi.fn(async () => "ran")
      await expect(shield().guard("refund", "stripe", {}, run)).rejects.toBeInstanceOf(ShieldError)
      expect(run).not.toHaveBeenCalled()
    }
  })
  it("an unreachable service (5xx, network) follows failMode", async () => {
    fetchMock.mockResolvedValueOnce(fail(503))
    await expect(shield("open").guard("refund", "stripe", {}, async () => "ran")).resolves.toBe("ran")
    fetchMock.mockRejectedValueOnce(new Error("down"))
    await expect(shield("closed").guard("refund", "stripe", {}, async () => "ran")).rejects.toMatchObject({ code: "BLOCKED" })
  })
  it("an approval nobody gave never runs the action, even fail-open", async () => {
    fetchMock.mockResolvedValueOnce(ok({ decision: "REQUIRE_APPROVAL", approvalId: "ap", requestId: "r" })).mockResolvedValue(ok({ status: "pending" }))
    const run = vi.fn(async () => "ran")
    await expect(shield().guard("refund", "stripe", {}, run)).rejects.toMatchObject({ code: "TIMEOUT" })
    expect(run).not.toHaveBeenCalled()
  })
  it("a refused approval poll stops at once", async () => {
    fetchMock.mockResolvedValueOnce(ok({ decision: "REQUIRE_APPROVAL", approvalId: "ap", requestId: "r" })).mockResolvedValue(fail(404))
    const run = vi.fn(async () => "ran")
    await expect(shield().guard("refund", "stripe", {}, run)).rejects.toMatchObject({ code: "UNKNOWN" })
    expect(run).not.toHaveBeenCalled()
  })
  it("ALLOW runs and BLOCK does not", async () => {
    fetchMock.mockResolvedValueOnce(ok({ decision: "ALLOW", requestId: "r" }))
    await expect(shield().guard("read", "x", {}, async () => 1)).resolves.toBe(1)
    fetchMock.mockResolvedValueOnce(ok({ decision: "BLOCK", reason: "invalid_amount", requestId: "r" }))
    await expect(shield().guard("refund", "x", { amount: "lots" }, async () => 1)).rejects.toMatchObject({ code: "BLOCKED" })
  })
})
