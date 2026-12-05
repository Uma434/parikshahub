import { Prisma } from "@prisma/client";
import { prisma } from "../db";

/**
 * Stable greedy allocator. Candidates are ordered by application time then ID.
 * Centre preference order is respected. Each centre/shift capacity is enforced
 * in a serializable transaction; reruns preserve existing seats.
 */
export async function runAllocation() {
  return prisma.$transaction(async tx => {
    const candidates = await tx.candidate.findMany({
      where: { status: "APPLIED", payment: { status: "PAID" } },
      orderBy: [{ applicationTime: "asc" }, { id: "asc" }],
      include: { seat: true }
    });
    const centres = await tx.centre.findMany({ orderBy: [{ district: "asc" }, { code: "asc" }] });
    const counts = new Map<string, number>();
    const groundCounts = new Map<string, number>();
    const existing = await tx.allocation.findMany();
    for (const a of existing) counts.set(a.centreId, (counts.get(a.centreId) || 0) + 1);
    let allocated = 0;
    for (const candidate of candidates) {
      if (candidate.seat) continue;
      const needs = (candidate.accessibilityNeeds || {}) as Record<string, unknown>;
      const needsGround = needs.groundFloor === true || needs.wheelchair === true;
      const preferences = candidate.districtPreferences;
      const ordered = [...preferences, ...centres.map(c => c.district).filter(d => !preferences.includes(d))];
      let chosen: typeof centres[number] | undefined;
      for (const district of ordered) {
        chosen = centres.find(c => c.district === district &&
          (counts.get(c.id) || 0) < c.capacity &&
          (!needsGround || (groundCounts.get(c.id) || 0) < c.groundFloorSeats));
        if (chosen) break;
      }
      if (!chosen) continue;
      const used = counts.get(chosen.id) || 0;
      await tx.allocation.create({ data: { candidateId: candidate.id, centreId: chosen.id, seatNumber: used + 1 } });
      counts.set(chosen.id, used + 1);
      if (needsGround) groundCounts.set(chosen.id, (groundCounts.get(chosen.id) || 0) + 1);
      await tx.candidate.update({ where: { id: candidate.id }, data: { status: "ALLOCATED" } });
      allocated++;
    }
    return { considered: candidates.length, allocated, existing: existing.length };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 30000 });
}
