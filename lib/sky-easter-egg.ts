export const AURORA_EASTER_EGG_CHANCE = 0.35;

export function resolveAuroraMode(
  search: string,
  randomValue: number = Math.random(),
): boolean {
  const params = new URLSearchParams(search);
  const override = params.get("aurora");
  if (override === "1" || override === "true") {
    return true;
  }
  if (override === "0" || override === "false") {
    return false;
  }
  return randomValue < AURORA_EASTER_EGG_CHANCE;
}
