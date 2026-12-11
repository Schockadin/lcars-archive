import "server-only";
import { MAX_ASSET_IMAGE_BYTES } from "@/lib/assetStorage";
import { getContentImageBytesByStorageKey, getContentImageForServing } from "@/lib/contentImages";
import { ownPortraitAssetKey } from "@/lib/imageThumbnails";

// Relative Galerie-URLs sind für den Browser bestimmt. Für das PDF lesen wir
// das Bildobjekt direkt, nachdem der Aufrufer den Zugriff auf die Figur und
// diese Funktion die Zugehörigkeit des Bildes geprüft hat.
export async function resolveCharacterSheetPortrait(
  characterId: number,
  src: string | null,
): Promise<string | null> {
  if (!src) return null;
  const galleryId = /^\/api\/content-images\/([1-9]\d*)$/.exec(src)?.[1];
  const assetKey = ownPortraitAssetKey(src, process.env.R2_ASSET_PUBLIC_BASE_URL);
  const convertedAsset = assetKey?.match(/\.(webp|gif)$/i);

  try {
    let storageKey;
    let mimeType;
    if (galleryId) {
      const id = Number(galleryId);
      if (!Number.isSafeInteger(id)) return null;
      const record = await getContentImageForServing(id);
      if (record?.image.contentType !== "character" || record.image.contentId !== characterId) {
        return null;
      }
      storageKey = record.storageKey;
      mimeType = record.image.contentMime;
    } else if (assetKey && convertedAsset) {
      storageKey = assetKey;
      mimeType = `image/${convertedAsset[1].toLowerCase()}`;
    } else {
      return src;
    }

    const object = await getContentImageBytesByStorageKey(storageKey);
    if (!object?.body.length || object.body.length > MAX_ASSET_IMAGE_BYTES) return null;
    if (mimeType === "image/png" || mimeType === "image/jpeg") {
      return `data:${mimeType};base64,${object.body.toString("base64")}`;
    }
    if (mimeType !== "image/webp" && mimeType !== "image/gif") return null;

    // React-PDF erwartet PNG oder JPEG. Wie beim Vorschaubild genügt bei
    // animierten Bildern der erste Frame, ohne den Ausschnitt einzubacken.
    const { default: sharp } = await import("sharp");
    const png = await sharp(object.body, {
      animated: false,
      limitInputPixels: 32 * 1024 * 1024,
      failOn: "error",
    }).rotate().resize({
      width: 2048,
      height: 2048,
      fit: "inside",
      withoutEnlargement: true,
    }).png().timeout({ seconds: 3 }).toBuffer();
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch {
    // Ein fehlendes oder kaputtes Bild verhindert den PDF-Export nicht.
    return null;
  }
}
