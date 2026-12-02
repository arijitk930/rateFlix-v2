import { v2 as sdk } from "cloudinary";
import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * The SDK reads CLOUDINARY_URL when it is first imported, which can be before
 * .env is loaded. Our wrapper must pass the credentials in explicitly. Other
 * tests mock this module, so nothing else would notice it breaking.
 */
describe("cloudinary configuration", () => {
  afterEach(() => {
    // Empty (not deleted): dotenv never overrides an existing variable, so a real
    // CLOUDINARY_URL in .env can not leak into these tests when modules reload.
    process.env.CLOUDINARY_URL = "";
    vi.restoreAllMocks();
    vi.resetModules();
  });

  it("passes the credentials from CLOUDINARY_URL to the SDK explicitly", async () => {
    process.env.CLOUDINARY_URL = "cloudinary://123456789:s3cret%40key@demo-cloud";
    vi.resetModules();
    const { isCloudinaryConfigured } = await import("../src/lib/cloudinary");

    expect(isCloudinaryConfigured).toBe(true);
    expect(sdk.config()).toMatchObject({
      cloud_name: "demo-cloud",
      api_key: "123456789",
      api_secret: "s3cret@key", // percent-decoded
      secure: true,
    });
  });

  it("is not configured without a URL", async () => {
    process.env.CLOUDINARY_URL = "";
    vi.resetModules();
    const { isCloudinaryConfigured } = await import("../src/lib/cloudinary");
    expect(isCloudinaryConfigured).toBe(false);
  });

  it.each([
    ["wrong scheme", "https://123456789:secret@demo-cloud"],
    ["missing secret", "cloudinary://123456789@demo-cloud"],
    ["placeholder text", "cloudinary://<api_key>:<api_secret>@<cloud_name>"],
    ["not a URL", "definitely not a url"],
  ])("rejects a malformed URL (%s) with a warning instead of crashing", async (_name, url) => {
    process.env.CLOUDINARY_URL = url;
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.resetModules();
    const { isCloudinaryConfigured } = await import("../src/lib/cloudinary");

    expect(isCloudinaryConfigured).toBe(false);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("malformed"));
  });
});
