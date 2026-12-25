import type { Area } from "react-easy-crop";

/**
 * Crops a region of an image and scales it to a 512x512 JPEG.
 * Transparent areas are filled with white.
 *
 * @param src - URL of the source image.
 * @param area - Region to crop.
 * @returns The cropped image as a file named `avatar.jpg`.
 * @throws If the image can't be decoded or the canvas export fails.
 */
export const cropImage = async (src: string, area: Area): Promise<File> => {
  const image = new Image();
  image.src = src;
  await image.decode();

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, 512, 512);
  ctx.drawImage(image, area.x, area.y, area.width, area.height, 0, 0, 512, 512);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.95),
  );

  if (!blob) {
    throw new Error("Failed to crop the image.");
  }

  return new File([blob], "avatar.jpg", { type: "image/jpeg" });
};
