'use server';
/**
 * @fileOverview A Genkit flow for generating personalized study schedules.
 *
 * - generateStudySchedule - A function that handles the study schedule generation process.
 * - GenerateStudyScheduleInput - The input type for the generateStudySchedule function.
 * - GenerateStudyScheduleOutput - The return type for the generateStudySchedule function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateStudyScheduleInputSchema = z.object({
  examDate: z.string().describe('The date of the exam in YYYY-MM-DD format.'),
  remainingTopics: z.array(z.string()).describe('A list of topics that need to be studied.'),
  subjectDifficulty: z.enum(['Easy', 'Medium', 'Hard']).describe('The perceived difficulty of the subject.'),
  dailyAvailableStudyHours: z.number().min(1).max(24).describe('The number of hours available for study each day.'),
  currentDate: z.string().describe('The current date in YYYY-MM-DD format, used as a reference to start the schedule from the next day.'),
});
export type GenerateStudyScheduleInput = z.infer<typeof GenerateStudyScheduleInputSchema>;

const DailyStudyEntrySchema = z.object({
  date: z.string().describe('The date for this study session in YYYY-MM-DD format.'),
  topics: z.array(z.string()).describe('List of topics to study on this day.'),
  estimatedHours: z.number().describe('Estimated hours required to cover the topics for this day.'),
});

const GenerateStudyScheduleOutputSchema = z.array(DailyStudyEntrySchema).describe('A day-by-day study schedule.');
export type GenerateStudyScheduleOutput = z.infer<typeof GenerateStudyScheduleOutputSchema>;

const generateStudySchedulePrompt = ai.definePrompt({
  name: 'generateStudySchedulePrompt',
  input: {schema: GenerateStudyScheduleInputSchema},
  output: {schema: GenerateStudyScheduleOutputSchema},
  prompt: `You are an AI study schedule generator. Your task is to create a detailed, day-by-day study plan.
The plan should help a student efficiently prepare for an exam by distributing remaining topics across available study days.

Here are the details:
- Current Date: {{{currentDate}}}
- Exam Date: {{{examDate}}}
- Remaining Topics:
{{#each remainingTopics}}
  - {{{this}}}
{{/each}}
- Subject Difficulty: {{{subjectDifficulty}}}
- Daily Available Study Hours: {{{dailyAvailableStudyHours}}}

Please generate a study schedule that meets the following criteria:
1.  The schedule should start from the day immediately following the 'Current Date' and end on or before the 'Exam Date'.
2.  Each day in the schedule should specify which topics to study and an estimated number of hours required for those topics.
3.  The total estimated hours for any given day must not exceed the 'Daily Available Study Hours'.
4.  Consider the 'Subject Difficulty': more difficult topics or subjects (e.g., 'Hard') might require more time or be split across multiple days.
5.  All 'Remaining Topics' must be covered in the schedule.
6.  The output must be a JSON array of daily study entries. Each entry must strictly adhere to the following TypeScript interface, including the field names and types:
    \`\`\`json
    {
      "date": "YYYY-MM-DD",
      "topics": ["Topic A", "Topic B"],
      "estimatedHours": 3.5
    }
    \`\`\`
    Ensure the JSON is well-formed and valid. Do not include any additional text or formatting outside the JSON array.`,
});

const generateStudyScheduleFlow = ai.defineFlow(
  {
    name: 'generateStudyScheduleFlow',
    inputSchema: GenerateStudyScheduleInputSchema.omit({ currentDate: true }), // currentDate will be added in the flow
    outputSchema: GenerateStudyScheduleOutputSchema,
  },
  async (input) => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    const formattedCurrentDate = `${year}-${month}-${day}`;

    const promptInput = {
      ...input,
      currentDate: formattedCurrentDate,
    };

    const {output} = await generateStudySchedulePrompt(promptInput);
    return output!;
  }
);

export async function generateStudySchedule(input: Omit<GenerateStudyScheduleInput, 'currentDate'>): Promise<GenerateStudyScheduleOutput> {
  return generateStudyScheduleFlow(input);
}
