import { isPhotoData } from "./photo.js";

// The photo of a drug, if it has one. Nothing is drawn for drugs without a photo.
export default function DrugPhoto({ drug, className = "" }) {
  if (!isPhotoData(drug?.photo)) return null;
  return (
    <img
      src={drug.photo}
      alt={`Photo of ${drug.name}`}
      className={`shrink-0 rounded-lg object-cover ${className}`}
    />
  );
}
