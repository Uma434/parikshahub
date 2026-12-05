import { describe, it, expect } from "vitest";

function score(key: Record<string,string[]>, dropped: string[], submitted: Record<string,string>) {
  let marks = 0;
  for (const [q, options] of Object.entries(key)) {
    if (dropped.includes(q)) { marks += 1; continue; }
    const answer = (submitted[q] || "").toUpperCase();
    if (!answer) continue;
    if (options.map(x => x.toUpperCase()).includes(answer)) marks += 1;
    else marks -= 0.25;
  }
  return marks;
}
describe("scoring rules", () => {
  it("accepts multiple correct answers and awards dropped question", () => {
    expect(score({Q1:["A"],Q2:["B","C"],Q3:["A"]},["Q3"],{Q1:"A",Q2:"C"})).toBe(3);
  });
  it("deducts 0.25 for wrong answer and zero for blank", () => {
    expect(score({Q1:["A"],Q2:["B"]},[],{Q1:"D",Q2:""})).toBe(-0.25);
  });
});
