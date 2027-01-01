// The invitation stores the exact line that guests read, including any prefix.
// Legacy free-form family lines remain meaningful without a relationship.
export function splitParentLine(value = "") {
  const match = value.match(/^([sd])\s*\/\s*o(?:\s+|$)/i);
  const prefix = match ? (match[1].toLowerCase() === "s" ? "S/o" : "D/o") : "";
  return { prefix, names: value.slice(match?.[0].length ?? 0) };
}
