'use client';
import { useState, useMemo } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { CalendarIcon, Loader2, Sparkles, Wand2 } from 'lucide-react';
import { format } from 'date-fns';
import { useCollection, useFirestore } from '@/firebase';
import { useStudent } from '@/hooks/use-student';
import { collection, query } from 'firebase/firestore';
import type { Chapter } from '@/lib/types';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { generateStudySchedule, type GenerateStudyScheduleOutput } from '@/ai/flows/generate-study-schedule-flow';
import Spinner from '@/components/Spinner';

const scheduleFormSchema = z.object({
  examDate: z.date({
    required_error: 'An exam date is required.',
  }),
  dailyHours: z.coerce.number().min(1, 'Must be at least 1 hour').max(12, 'Cannot exceed 12 hours'),
});

type ScheduleFormValues = z.infer<typeof scheduleFormSchema>;

export default function SchedulePage() {
  const { student } = useStudent();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [schedule, setSchedule] = useState<GenerateStudyScheduleOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const chaptersQuery = useMemo(() => {
    if (!student || !firestore) return null;
    return query(collection(firestore, 'students', student.id, 'topics'));
  }, [student, firestore]);

  const { data: chapters, isLoading: chaptersLoading } = useCollection<Chapter>(chaptersQuery);

  const form = useForm<ScheduleFormValues>({
    resolver: zodResolver(scheduleFormSchema),
    defaultValues: {
      dailyHours: 2,
    },
  });

  const remainingTopics = useMemo(() => {
    return chapters?.filter(c => c.status !== 'Completed').map(c => c.name) || [];
  }, [chapters]);

  async function onSubmit(data: ScheduleFormValues) {
    if (remainingTopics.length === 0) {
      toast({
        title: 'All Done!',
        description: 'You have completed all your chapters. No schedule needed!',
      });
      return;
    }

    setIsLoading(true);
    setSchedule(null);

    try {
      const generatedSchedule = await generateStudySchedule({
        examDate: format(data.examDate, 'yyyy-MM-dd'),
        dailyAvailableStudyHours: data.dailyHours,
        remainingTopics: remainingTopics,
        subjectDifficulty: 'Medium', // Defaulting for simplicity
      });
      setSchedule(generatedSchedule);
      toast({
        title: 'Schedule Generated!',
        description: 'Your personalized AI study plan is ready.',
      });
    } catch (error) {
      console.error('Failed to generate study schedule:', error);
      toast({
        variant: 'destructive',
        title: 'Generation Failed',
        description: 'The AI failed to create a schedule. Please try again.',
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-1">
        <Card>
          <CardHeader>
            <CardTitle>Create AI Study Plan</CardTitle>
            <CardDescription>Tell the AI your goals, and it will generate a personalized schedule.</CardDescription>
          </CardHeader>
          <CardContent>
            {chaptersLoading ? (
              <div className="flex items-center justify-center p-8"><Spinner /></div>
            ) : (
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <FormField
                    control={form.control}
                    name="examDate"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>Exam Date</FormLabel>
                        <Popover>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant={'outline'}
                                className={cn(
                                  'w-full pl-3 text-left font-normal',
                                  !field.value && 'text-muted-foreground'
                                )}
                              >
                                {field.value ? (
                                  format(field.value, 'PPP')
                                ) : (
                                  <span>Pick a date</span>
                                )}
                                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              mode="single"
                              selected={field.value}
                              onSelect={field.onChange}
                              disabled={(date) => date < new Date()}
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="dailyHours"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Daily Study Hours</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder="e.g., 3" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Wand2 className="mr-2 h-4 w-4" />
                    )}
                    Generate Schedule
                  </Button>
                </form>
              </Form>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="lg:col-span-2">
        <Card className="min-h-[500px]">
          <CardHeader>
            <CardTitle>Your Study Plan</CardTitle>
            <CardDescription>The generated schedule will appear below.</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
                <div className="flex flex-col items-center justify-center text-center text-muted-foreground py-20">
                    <Sparkles className="h-12 w-12 mb-4 animate-pulse text-primary"/>
                    <p className="font-medium">AI is crafting your plan...</p>
                    <p className="text-sm max-w-xs mx-auto">Please wait a moment.</p>
                </div>
            ) : schedule ? (
              <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
                {schedule.map((day) => (
                  <div key={day.date} className="p-4 border rounded-lg">
                    <div className="flex justify-between items-center">
                        <h3 className="font-semibold">{format(new Date(day.date), 'EEEE, MMMM d')}</h3>
                        <p className="text-sm text-muted-foreground">{day.estimatedHours} hrs</p>
                    </div>
                    <ul className="mt-2 list-disc list-inside text-sm text-muted-foreground space-y-1">
                        {day.topics.map(topic => <li key={topic}>{topic}</li>)}
                    </ul>
                  </div>
                ))}
              </div>
            ) : (
                <div className="flex flex-col items-center justify-center text-center text-muted-foreground py-20">
                    <Sparkles className="h-12 w-12 mb-4"/>
                    <p className="mb-2 font-medium">Your plan awaits</p>
                    <p className="text-sm max-w-xs mx-auto mb-4">Fill in the details on the left to generate a personalized study schedule with AI.</p>
                </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
