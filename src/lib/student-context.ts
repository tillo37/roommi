import "server-only";
import type { Repository } from "@/lib/data/repository";
import { studyWindow, type StudyWindow } from "@/lib/domain/lease-fit";
import type { Profile, StudentProfile, University } from "@/lib/domain/types";

export interface StudentContext {
  student: StudentProfile | null;
  /** The campus to measure commutes to: explicit pick first, else the student's own university. */
  campus: University | null;
  window: StudyWindow | null;
  universities: University[];
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function getStudentContext(
  repo: Repository,
  user: Profile,
  opts: { campusId?: string; moveIn?: string } = {},
): Promise<StudentContext> {
  const [student, universities] = await Promise.all([
    user.role === "tenant" ? repo.getStudentProfile(user.id) : Promise.resolve(null),
    repo.listUniversities(),
  ]);
  const campusId = opts.campusId ?? student?.universityId;
  const campus = universities.find((u) => u.id === campusId) ?? null;
  const window = student ? studyWindow(student, todayIso(), opts.moveIn) : null;
  return { student, campus, window, universities };
}
