const ROOM_OCCUPANCY_THERAPY_TYPES = new Set([
  "nature therapy",
  "yoga therapy",
]);

/**
 * Returns the booked person count only for Nature Therapy and Yoga Therapy.
 */
export function getNatureOrYogaPersonCount(item) {
  if (!item) return null;

  const therapyType = item.therapyType || item.TherapyType || "";
  const trimmedType =
    typeof therapyType === "string" ? therapyType.trim().toLowerCase() : "";

  if (trimmedType && !ROOM_OCCUPANCY_THERAPY_TYPES.has(trimmedType)) {
    return null;
  }

  const rawCount =
    item.noOfPersons ??
    item.NoOfPersons ??
    item.no_Of_Person ??
    item.noOfPerson ??
    null;

  if (rawCount === null || rawCount === undefined || rawCount === "") {
    return null;
  }

  const parsed = Number(rawCount);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return null;
  }

  return Math.trunc(parsed);
}

export function formatPersonCountLabel(count) {
  if (count == null || count <= 0) return "";
  return `${count} ${count === 1 ? "Person" : "Persons"}`;
}
