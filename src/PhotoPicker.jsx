import { useRef, useState } from "react";
import { shrinkPhoto } from "./photo.js";

// "Take a photo" and "Choose from gallery" for the Add medication form. value is the small JPEG (or "").
// Two buttons, because many phones only show saved photos when the file chooser opens
// without the camera. The camera input opens the camera straight away.
export default function PhotoPicker({ value, onChange }) {
  const gallery = useRef(null);
  const camera = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function chosen(e) {
    const file = e.target.files?.[0];
    e.target.value = "";                       // choosing the same photo again still works
    if (!file) return;
    setError("");
    setBusy(true);
    try {
      onChange(await shrinkPhoto(file));
    } catch (err) {
      setError(err.message || "That photo could not be used.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mb-3">
      <p className="mb-2 text-slate">Photo of the medicine (optional)</p>
      <input
        ref={gallery}
        id="photo"
        type="file"
        accept="image/*"
        className="hidden"
        onChange={chosen}
        aria-label="Photo from gallery"
      />
      <input
        ref={camera}
        id="photo-camera"
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={chosen}
        aria-label="Photo from camera"
      />
      <div className="flex items-center gap-3">
        {value && (
          <img src={value} alt="Your photo of the medicine" className="h-20 w-20 shrink-0 rounded-lg object-cover" />
        )}
        <div className="flex flex-col items-start gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => camera.current?.click()}
            className="rounded-lg border border-teal bg-white px-4 py-3 font-semibold text-teal disabled:opacity-50"
          >
            Take a photo
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => gallery.current?.click()}
            className="rounded-lg border border-teal bg-white px-4 py-3 font-semibold text-teal disabled:opacity-50"
          >
            Choose from gallery
          </button>
          {busy && <p className="text-sm text-slate">Preparing photo...</p>}
          {value && !busy && (
            <button type="button" onClick={() => onChange("")} className="text-sm font-semibold text-teal">
              Remove photo
            </button>
          )}
        </div>
      </div>
      <p className="mt-2 text-xs text-gray-600">
        Photograph the tablets or the packet. Leave out your name and other personal details.
      </p>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
