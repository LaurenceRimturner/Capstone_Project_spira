export function isValidEntry(
  title: unknown,
  text: unknown,
  date: unknown,
  type?: unknown,
  time?: unknown,
  location?: unknown,
  emotion?: unknown,
) {
  const types = ["entry", "appointment", "milestone", "mood"];
  if (type !== undefined && !types.includes(type as string)) {
    return false;
  }

  if (type !== "mood") {
    if (typeof title !== "string") return false;
    if (title.trim() === "") return false;
    if (title.trim().length > 100) return false;
  }

  const textIsOptional = type === "milestone" || type === "mood";
  if (text === undefined) {
    if (!textIsOptional) return false;
  } else {
    if (typeof text !== "string") return false;
    if (text.trim().length > 5000) return false;
    if (text.trim() === "" && !textIsOptional) return false;
  }

  if (date !== undefined) {
    if (typeof date !== "string") return false;
    if (Number.isNaN(new Date(date).getTime())) return false;
  }

  if (type === "appointment") {
    if (typeof time !== "string") return false;
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return false;

    if (location !== undefined) {
      if (typeof location !== "string") return false;
      if (location.trim().length > 100) return false;
    }
  }

  if (type === "mood") {
    const emotions = [
      "euphoric",
      "happy",
      "neutral",
      "nervous",
      "dysphoric",
      "sad",
      "exhausted",
      "angry",
    ];
    if (typeof emotion !== "string") return false;
    if (!emotions.includes(emotion)) return false;
  }

  return true;
}
