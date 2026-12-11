// @vitest-environment node
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getContentImageBytesByStorageKey, getContentImageForServing } from "@/lib/contentImages";
import { resolveCharacterSheetPortrait } from "./characterSheetPortrait";

vi.mock("@/lib/contentImages", () => ({
  getContentImageForServing: vi.fn(),
  getContentImageBytesByStorageKey: vi.fn(),
}));

const galleryPortrait = {
  storageKey: "content-images/character/7/portrait.png",
  image: {
    id: 8,
    contentType: "character" as const,
    contentId: 7,
    contentMime: "image/png",
    sizeBytes: 3,
    uploadedBy: 1,
    createdAt: "2026-12-11",
  },
};

beforeEach(() => {
  vi.resetAllMocks();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("Porträtdatei für den Charakterbogen", () => {
  it("bettet ein Galeriebild der Figur aus dem Speicher ein", async () => {
    const body = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAQAAAACCAIAAADwyuo0AAAAFUlEQVR4nGP4z8Dwn4EBTMDQfzACAHCpCff5D7xDAAAAAElFTkSuQmCC", "base64");
    vi.mocked(getContentImageForServing).mockResolvedValue(galleryPortrait);
    vi.mocked(getContentImageBytesByStorageKey).mockResolvedValue({ body, contentType: "image/png" });

    expect(await resolveCharacterSheetPortrait(7, "/api/content-images/8"))
      .toBe(`data:image/png;base64,${body.toString("base64")}`);
    expect(getContentImageBytesByStorageKey).toHaveBeenCalledWith(galleryPortrait.storageKey);
  });

  it("liest keine Bildbytes einer anderen Figur", async () => {
    vi.mocked(getContentImageForServing).mockResolvedValue(galleryPortrait);

    expect(await resolveCharacterSheetPortrait(9, "/api/content-images/8")).toBeNull();
    expect(getContentImageBytesByStorageKey).not.toHaveBeenCalled();
  });

  it("wandelt ein hochgeladenes WebP unter Beibehaltung der Maße in PNG um", async () => {
    const base = "https://assets.example.test";
    const key = "character-portraits/8420c26d-86ff-4cd7-9951-ab3e4eb44297.webp";
    vi.stubEnv("R2_ASSET_PUBLIC_BASE_URL", base);
    const body = await sharp({
      create: { width: 40, height: 20, channels: 3, background: "blue" },
    }).webp().toBuffer();
    vi.mocked(getContentImageBytesByStorageKey).mockResolvedValue({ body, contentType: "image/webp" });

    const source = await resolveCharacterSheetPortrait(7, `${base}/${key}`);

    expect(getContentImageBytesByStorageKey).toHaveBeenCalledWith(key);
    expect(source).toMatch(/^data:image\/png;base64,/);
    const converted = Buffer.from(source?.split(",")[1] ?? "", "base64");
    expect(await sharp(converted).metadata()).toMatchObject({ format: "png", width: 40, height: 20 });
  });

  it("lässt ein fehlendes Objekt aus und behält bisherige externe URLs bei", async () => {
    vi.mocked(getContentImageForServing).mockResolvedValue(galleryPortrait);
    vi.mocked(getContentImageBytesByStorageKey).mockResolvedValue(null);
    const legacy = "https://example.test/portrait.jpg";

    expect(await resolveCharacterSheetPortrait(7, "/api/content-images/8")).toBeNull();
    expect(await resolveCharacterSheetPortrait(7, legacy)).toBe(legacy);
  });
});
