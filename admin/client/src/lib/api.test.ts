import { afterEach, describe, expect, it, vi } from "vitest";
import { adminApi, uploadAdminImage } from "./api";

const reply = (data: unknown) => new Response(JSON.stringify({ data }));

afterEach(() => vi.unstubAllGlobals());

describe("admin API integration contract", () => {
  it("uses the server session for login and unwraps the response", async () => {
    const data = { admin: { id: "staff" }, expiresAt: "test" };
    const fetchMock = vi.fn().mockResolvedValue(reply(data));
    vi.stubGlobal("fetch", fetchMock);

    await expect(adminApi.login("staff", "test-password")).resolves.toEqual(data);
    const [[url, request]] = fetchMock.mock.calls;
    expect(url).toMatch(/\/admin\/auth\/login$/);
    expect(request).toMatchObject({ method: "POST", credentials: "include" });
    expect(JSON.parse(request.body)).toEqual({ username: "staff", password: "test-password" });
    expect(request.headers.get("Idempotency-Key")).toBeTruthy();
  });

  it("sends the image bytes to storage without forwarding the admin session", async () => {
    const storageUrl = "https://storage.invalid/image.png";
    const publicUrl = "https://public.invalid/image.png";
    const image = new File([new Uint8Array([137, 80, 78, 71])], "image.png", { type: "image/png" });
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(reply({ uploadId: "sample", uploadUrl: storageUrl }))
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
      .mockResolvedValueOnce(reply({ publicUrl }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(uploadAdminImage(image)).resolves.toBe(publicUrl);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      expect.stringMatching(/\/uploads\/presign$/), storageUrl,
      expect.stringMatching(/\/uploads\/sample\/confirm$/),
    ]);
    expect(fetchMock.mock.calls[1][1]).toMatchObject({
      method: "PUT", credentials: "omit", headers: { "Content-Type": "image/png" }, body: image,
    });
    expect(fetchMock.mock.calls[2][1]).toMatchObject({ method: "POST", credentials: "include" });
  });
});
