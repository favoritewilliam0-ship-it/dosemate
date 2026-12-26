// A photo of a medicine is shrunk to a small JPEG, so it can be saved inside the drug itself.
// (Photo files would need paid storage. A small picture saved as text is free.)

export const PHOTO_SIDES = [320, 240, 160];      // the longest side in pixels, tried in this order
export const PHOTO_MAX_CHARS = 150000;           // far below the 1 MB Firestore allows for one drug

// The size a photo is shrunk to: its longest side becomes at most `max`, its shape stays the same
export function fitSize(width, height, max = PHOTO_SIDES[0]) {
  const longest = Math.max(width, height);
  const scale = longest > 0 ? Math.min(1, max / longest) : 1;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

// Only a small JPEG made by shrinkPhoto is shown or saved
export function isPhotoData(value) {
  return (
    typeof value === "string" &&
    value.startsWith("data:image/jpeg;base64,") &&
    value.length <= PHOTO_MAX_CHARS
  );
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("That file could not be opened as a photo."));
    img.src = url;
  });
}

// A photo file from the camera or gallery -> a small JPEG as text ("data:image/jpeg;base64,...")
export async function shrinkPhoto(file) {
  if (!file || !String(file.type).startsWith("image/")) {
    throw new Error("Please choose a photo.");
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    for (const side of PHOTO_SIDES) {
      const { width, height } = fitSize(img.naturalWidth, img.naturalHeight, side);
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      const data = canvas.toDataURL("image/jpeg", 0.7);
      if (isPhotoData(data)) return data;
    }
    throw new Error("This photo is too detailed. Please try another one.");
  } finally {
    URL.revokeObjectURL(url);
  }
}
