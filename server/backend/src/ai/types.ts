import { z } from 'zod';

export const SUBJECTS = ['Calculus I', 'Quantum Mechanics', 'Data Structures', 'Organic Chemistry', 'Technical Writing', 'Molecular Biology'] as const;
export type Subject = (typeof SUBJECTS)[number];
export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export const QuestionSchema = z.object({
  stem: z.string().min(8).max(600),
  options: z.array(z.string().min(1).max(200)).length(4),
  answer: z.number().int().min(0).max(3),
  topic: z.string().min(2).max(80),
  marks: z.number().int().min(1).max(10),
});
export type Question = z.infer<typeof QuestionSchema>;

export interface GenerateRequest {
  subject: Subject;
  count: number;
  difficulty: Difficulty;
  /** Random seed so each paper differs even with the same settings. */
  seed: number;
}

export interface QuestionProvider {
  readonly name: string;
  readonly model: string;
  generate(req: GenerateRequest): Promise<Question[]>;
}

/** Reject papers with duplicate stems or answers out of range; both providers go through this. */
export function validatePaper(questions: unknown, count: number): Question[] {
  const parsed = z.array(QuestionSchema).length(count).parse(questions);
  const stems = new Set<string>();
  for (const q of parsed) {
    const key = q.stem.trim().toLowerCase();
    if (stems.has(key)) throw new Error(`Duplicate question: ${q.stem.slice(0, 60)}`);
    stems.add(key);
    if (new Set(q.options.map((o) => o.trim().toLowerCase())).size !== 4) throw new Error(`Duplicate options in: ${q.stem.slice(0, 60)}`);
  }
  return parsed;
}
