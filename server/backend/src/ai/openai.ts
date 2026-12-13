import { z } from 'zod';
import { type GenerateRequest, type Question, type QuestionProvider, validatePaper } from './types.ts';

const responseSchema = {
  name: 'exam_paper',
  strict: true,
  schema: {
    type: 'object',
    additionalProperties: false,
    required: ['questions'],
    properties: {
      questions: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['stem', 'options', 'answer', 'topic', 'marks'],
          properties: {
            stem: { type: 'string' },
            options: { type: 'array', items: { type: 'string' } },
            answer: { type: 'integer', description: 'Index 0-3 of the correct option' },
            topic: { type: 'string' },
            marks: { type: 'integer' },
          },
        },
      },
    },
  },
} as const;

const completionSchema = z.object({ choices: z.array(z.object({ message: z.object({ content: z.string().nullable() }) })).min(1) });

/**
 * Any OpenAI-compatible chat completions endpoint with structured outputs.
 * The prompt contains only subject, count and difficulty: no student or staff data.
 */
export class OpenAIProvider implements QuestionProvider {
  readonly name = 'openai';
  readonly model: string;
  readonly #apiKey: string;
  readonly #baseUrl: string;

  constructor(apiKey: string, baseUrl: string, model: string) {
    this.#apiKey = apiKey;
    this.#baseUrl = baseUrl;
    this.model = model;
  }

  async generate(req: GenerateRequest): Promise<Question[]> {
    const res = await fetch(`${this.#baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${this.#apiKey}` },
      signal: AbortSignal.timeout(120_000),
      body: JSON.stringify({
        model: this.model,
        seed: req.seed,
        response_format: { type: 'json_schema', json_schema: responseSchema },
        messages: [
          {
            role: 'system',
            content:
              'You write university examination papers. Produce original multiple-choice questions with exactly four options and one correct answer. ' +
              'Questions must be unambiguous, factually correct, cover different topics of the syllabus, and never repeat. Distractors must be plausible. ' +
              'Marks: Easy 1-2, Medium 2-3, Hard 3-5.',
          },
          { role: 'user', content: `Subject: ${req.subject}\nDifficulty: ${req.difficulty}\nNumber of questions: ${req.count}` },
        ],
      }),
    });
    if (!res.ok) throw new Error(`Question provider returned ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const body = completionSchema.parse(await res.json());
    const content = body.choices[0]?.message.content;
    if (!content) throw new Error('Question provider returned an empty response');
    return validatePaper((JSON.parse(content) as { questions: unknown }).questions, req.count);
  }
}
