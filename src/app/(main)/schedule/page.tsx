'use client';
import { useState, useEffect, useMemo } from 'react';
import { useFirestore, useCollection, useDoc } from '@/firebase';
import { useStudent } from '@/hooks/use-student';
import { collection, query, doc, setDoc, Timestamp, orderBy } from 'firebase/firestore';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { generateStudySchedule } from '@/ai/flows/generate-study-schedule-flow';
import type { Subject, Topic, StudySchedule } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { Calendar as CalendarIcon, Wand2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import Spinner from '@/components/Spinner';

const scheduleSchema = z.object({
    subjectId: z.string().min(1, 'Please select a subject.'),
    examDate: z.date({ required_error: 'Please select an exam date.' }),
    dailyHours: z.number().min(1).max(12),
});

type ScheduleFormValues = z.infer<typeof scheduleSchema>;

export default function SchedulePage() {
    const { student } = useStudent();
    const firestore = useFirestore();
    const { toast } = useToast();
    const [isGenerating, setIsGenerating] = useState(false);

    const form = useForm<ScheduleFormValues>({
        resolver: zodResolver(scheduleSchema),
        defaultValues: { dailyHours: 3 },
    });

    const subjectsQuery = useMemo(() => {
        if (!student || !firestore) return null;
        return query(collection(firestore, 'students', student.id, 'subjects'), orderBy('name'));
    }, [student, firestore]);
    const { data: subjects } = useCollection<Subject>(subjectsQuery);

    const topicsQuery = useMemo(() => {
        if (!student || !firestore) return null;
        return query(collection(firestore, 'students', student.id, 'topics'));
    }, [student, firestore]);
    const { data: topics } = useCollection<Topic>(topicsQuery);

    const scheduleRef = useMemo(() => {
        if (!student || !firestore) return null;
        return doc(firestore, 'students', student.id, 'schedule', 'main');
    }, [student, firestore]);
    const { data: scheduleData, isLoading: scheduleLoading } = useDoc<StudySchedule>(scheduleRef);
    const schedule = scheduleData?.schedule;


    const handleGenerateSchedule = async (data: ScheduleFormValues) => {
        if (!student || !firestore) return;
        setIsGenerating(true);

        const selectedSubject = subjects?.find(s => s.id === data.subjectId);
        if (!selectedSubject) {
            toast({ variant: 'destructive', title: 'Error', description: 'Selected subject not found.' });
            setIsGenerating(false);
            return;
        }

        const remainingTopics = topics?.filter(t => t.subjectId === data.subjectId && !t.completed).map(t => t.name) || [];
        
        if (remainingTopics.length === 0) {
            toast({ title: 'All Done!', description: 'All topics for this subject are completed.' });
            setIsGenerating(false);
            return;
        }

        try {
            const result = await generateStudySchedule({
                examDate: format(data.examDate, 'yyyy-MM-dd'),
                remainingTopics: remainingTopics,
                subjectDifficulty: selectedSubject.difficulty,
                dailyAvailableStudyHours: data.dailyHours,
            });
            
            await setDoc(doc(firestore, 'students', student.id, 'schedule', 'main'), {
                schedule: result,
                createdAt: Timestamp.now(),
                subjectId: data.subjectId,
            });

            toast({ title: 'Success', description: 'Your new study schedule is ready!' });
        } catch (error) {
            console.error(error);
            toast({ variant: 'destructive', title: 'Generation Failed', description: 'Could not generate study schedule.' });
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold">AI Study Schedule</h1>
            </div>
            
            <div className="grid gap-6 lg:grid-cols-3">
                <Card className="lg:col-span-1">
                    <CardHeader>
                        <CardTitle>Generate a Plan</CardTitle>
                        <CardDescription>Let AI create an optimized study schedule for you.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={form.handleSubmit(handleGenerateSchedule)} className="space-y-4">
                            <div>
                                <Label>Subject</Label>
                                <Controller
                                    control={form.control}
                                    name="subjectId"
                                    render={({ field }) => (
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <SelectTrigger><SelectValue placeholder="Select a subject" /></SelectTrigger>
                                            <SelectContent>
                                                {subjects?.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                    )}
                                />
                                {form.formState.errors.subjectId && <p className="text-sm text-destructive mt-1">{form.formState.errors.subjectId.message}</p>}
                            </div>
                            <div>
                               <Label>Exam Date</Label>
                                <Controller
                                    control={form.control}
                                    name="examDate"
                                    render={({ field }) => (
                                        <Popover>
                                            <PopoverTrigger asChild>
                                                <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !field.value && "text-muted-foreground")}>
                                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                                    {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}
                                                </Button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus /></PopoverContent>
                                        </Popover>
                                    )}
                                />
                                {form.formState.errors.examDate && <p className="text-sm text-destructive mt-1">{form.formState.errors.examDate.message}</p>}
                            </div>
                            <div>
                                <Label>Daily Study Hours</Label>
                                <Controller
                                    control={form.control}
                                    name="dailyHours"
                                    render={({ field }) => <Input type="number" min="1" max="12" {...field} onChange={e => field.onChange(parseInt(e.target.value, 10))}/>}
                                />
                            </div>
                            <Button type="submit" className="w-full" disabled={isGenerating}>
                                {isGenerating ? <Spinner className="mr-2 h-4 w-4" /> : <Wand2 className="mr-2 h-4 w-4" />}
                                Generate Schedule
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle>Your Schedule</CardTitle>
                        <CardDescription>Your day-by-day plan to ace the exam.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {scheduleLoading ? <div className="flex justify-center p-8"><Spinner/></div> :
                        schedule && schedule.length > 0 ? (
                            <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
                                {schedule.map((day, index) => (
                                    <div key={index} className="p-4 rounded-lg border bg-card-foreground/5">
                                        <p className="font-semibold text-primary">{format(new Date(day.date), 'EEEE, MMMM do')}</p>
                                        <p className="text-sm text-muted-foreground mb-2">Estimated: {day.estimatedHours} hours</p>
                                        <ul className="list-disc list-inside space-y-1">
                                            {day.topics.map((topic, i) => <li key={i}>{topic}</li>)}
                                        </ul>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center text-muted-foreground p-8">
                                No schedule generated yet. Fill out the form to create one!
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
