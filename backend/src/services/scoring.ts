import { prisma } from "../db";

export async function calculateScore(candidateId: string, shift: string, submitted: Record<string,string>, wrongCount: number) {
  const key = await prisma.answerKey.findFirst({ where: { shift }, orderBy: { version: "desc" } });
  if (!key) throw new Error(`No answer key configured for ${shift}`);
  const answers = key.answers as Record<string,string[]>;
  const dropped = new Set(key.droppedQuestions);
  let rawMarks = 0;
  for (const [question, correctOptions] of Object.entries(answers)) {
    if (dropped.has(question)) { rawMarks += 1; continue; }
    const answer = (submitted[question] || "").trim().toUpperCase();
    if (!answer) continue;
    if (correctOptions.map(x => x.toUpperCase()).includes(answer)) rawMarks += 1;
    else rawMarks -= 0.25;
  }
  return prisma.score.upsert({
    where: { candidateId_shift_keyVersion: { candidateId, shift, keyVersion: key.version } },
    create: { candidateId, shift, keyVersion: key.version, rawMarks, wrongCount },
    update: { rawMarks, wrongCount }
  });
}
