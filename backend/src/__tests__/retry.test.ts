import { describe, it, expect, vi } from "vitest"
import { withExponentialBackoff } from "../utils/retry"

vi.mock("../utils/retry", async (importOriginal) => {
  const mod = await importOriginal<typeof import("../utils/retry")>()
  return {
    ...mod,
  }
})

describe("withExponentialBackoff", () => {
  it("returns result on first success", async () => {
    const fn = vi.fn().mockResolvedValue("ok")
    const result = await withExponentialBackoff(fn, { baseDelayMs: 1, maxDelayMs: 1 })
    expect(result).toBe("ok")
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it("retries on failure and succeeds", async () => {
    const fn = vi.fn()
      .mockRejectedValueOnce(new Error("fail 1"))
      .mockRejectedValueOnce(new Error("fail 2"))
      .mockResolvedValue("ok")

    const result = await withExponentialBackoff(fn, { baseDelayMs: 1, maxDelayMs: 1 })
    expect(result).toBe("ok")
    expect(fn).toHaveBeenCalledTimes(3)
  })

  it("throws after max retries exceeded", async () => {
    const fn = vi.fn().mockRejectedValue(new Error("always fails"))

    await expect(
      withExponentialBackoff(fn, { maxRetries: 2, baseDelayMs: 1, maxDelayMs: 1 }),
    ).rejects.toThrow("always fails")
    expect(fn).toHaveBeenCalledTimes(3)
  })

  it("returns result after exactly maxRetries failures", async () => {
    const fn = vi.fn()
      .mockRejectedValueOnce(new Error("fail"))
      .mockResolvedValue("ok")

    const result = await withExponentialBackoff(fn, { maxRetries: 3, baseDelayMs: 1, maxDelayMs: 1 })
    expect(result).toBe("ok")
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it("with zero retries, throws immediately on failure", async () => {
    const fn = vi.fn().mockRejectedValue(new Error("fail"))

    await expect(
      withExponentialBackoff(fn, { maxRetries: 0, baseDelayMs: 1, maxDelayMs: 1 }),
    ).rejects.toThrow("fail")
    expect(fn).toHaveBeenCalledTimes(1)
  })
})
