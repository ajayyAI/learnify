// Transform empty strings to undefined
export const emptyStringToUndefined = (val: unknown) =>
  typeof val === "string" && val.trim() === "" ? undefined : val;

// Convert string to number, or undefined if invalid/empty
export const toNumberOrUndefined = (val: unknown) => {
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (trimmed === "") return undefined;
    const parsed = Number.parseInt(trimmed, 10);
    return Number.isNaN(parsed) ? undefined : parsed;
  }
  return val;
};

// Convert string to boolean, or undefined if not "true"/"false" or "1"/"0"
export const toBoolean = (val: unknown) => {
  if (typeof val === "string") {
    const trimmed = val.trim().toLowerCase();
    if (trimmed === "true" || trimmed === "1") return true;
    if (trimmed === "false" || trimmed === "0") return false;
  }
  return undefined;
};

// Trim strings and convert empty strings to undefined
export const toTrimmedStringOrUndefined = (val: unknown) =>
  typeof val === "string" ? (val.trim() === "" ? undefined : val.trim()) : val;
