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

const RemainingTopicSchema = z.object({
  name: z.string(),
  priority: z.enum(['High', 'Medium', 'Low']),
  difficulty: z.enum(['Hard', 'Medium', 'Easy']),
});

const GenerateStudyScheduleInputSchema = z.object({
  examDate: z.string().describe('The date of the exam in YYYY-MM-DD format.'),
  remainingTopics: z.array(RemainingTopicSchema).describe('A list of topics that need to be studied, including their priority and difficulty.'),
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
  prompt: `You are an expert AI study planner for a student preparing for major exams. Your task is to create an intelligent, balanced, and effective day-by-day study plan.

The student has provided the following details:
- Current Date: {{{currentDate}}}
- Exam Date: {{{examDate}}}
- Daily Available Study Hours: {{{dailyAvailableStudyHours}}}
- Overall Subject Difficulty: {{{subjectDifficulty}}}
- Remaining Topics to Cover:
{{#each remainingTopics}}
  - Topic: "{{{name}}}" (Priority: {{{priority}}}, Difficulty: {{{difficulty}}})
{{/each}}

Please generate a study schedule adhering to these critical principles:
1.  **Prioritization:** Give precedence to topics marked with 'High' priority. These should appear earlier in the schedule.
2.  **Workload Balancing:** Distribute the workload evenly across the study period. Avoid overloading any single day. The total estimated hours for any day must NOT exceed the 'Daily Available Study Hours'.
3.  **Topic Mixing:** Create a mix of topics each day. If possible, pair a 'Hard' topic with one or two 'Easy' or 'Medium' topics to maintain motivation and prevent burnout.
4.  **Time Estimation:** Accurately estimate the study hours for each day's assigned topics. 'Hard' topics require more time than 'Medium' or 'Easy' ones. A single 'Hard' topic might take 2-3 hours, while an 'Easy' one might take 30-60 minutes.
5.  **Complete Coverage:** Ensure every single topic from the 'Remaining Topics' list is included in the schedule.
6.  **Schedule Boundaries:** The plan must start on the day after the 'Current Date' and must end on or before the 'Exam Date'. Do not schedule any study sessions on the exam date itself.

Your output must be a valid JSON array of daily study entries, with no other text or explanation. Each entry must strictly follow this format:
\`\`\`json
{
  "date": "YYYY-MM-DD",
  "topics": ["Topic A", "Topic B"],
  "estimatedHours": 3.5
}
\`\`\``,
});

const generateStudyScheduleFlow = ai.defineFlow(
  {
    name: 'generateStudyScheduleFlow',
    inputSchema: GenerateStudyScheduleInputSchema.omit({ currentDate: true }),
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
