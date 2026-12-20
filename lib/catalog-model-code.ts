// Accept lookalike letters only within model codes, not in ordinary search text.
const lookalikes: Record<string, string> = { А: "A", В: "B", Е: "E", І: "I", К: "K", М: "M", Н: "H", О: "O", Р: "P", С: "C", Т: "T", У: "Y", Х: "X" };

const modelCodeSource = String.raw`(\p{L}{1,4})[\s\p{Pd}]*(\d{1,5})(\p{L}?)`;
const modelCodeQuery = new RegExp(`^${modelCodeSource}$`, "u");
const sameLetter = (left: string, right: string) =>
  (lookalikes[left] || left) === (lookalikes[right] || right) ||
  (left === "С" && right === "S") || (left === "S" && right === "С");

export function getSearchedModelCode(query: string) {
  const match = query.match(modelCodeQuery);
  return match ? match.slice(1).join("").toUpperCase() : null;
}

export function matchesCatalogModelCode(name: string, code: string) {
  const pattern = new RegExp(String.raw`(?:^|[^\p{L}\p{N}])${modelCodeSource}(?![\p{L}\p{N}])`, "gu");
  return Array.from(name.matchAll(pattern)).some((match) => {
    const candidate = Array.from(match.slice(1).join("").toUpperCase());
    const query = Array.from(code);
    return candidate.length === query.length && candidate.every((character, index) => sameLetter(character, query[index]));
  });
}
