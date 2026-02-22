'use client';

import { useMemo, useState } from 'react';
import { useFirestore, useCollection, useDoc } from '@/firebase';
import { useStudent } from '@/hooks/use-student';
import { collection, query, orderBy, limit, where, doc, Timestamp } from 'firebase/firestore';
import type { Subject, Todo, StudySchedule, StudyDay } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { Checkbox } from '@/components/ui/checkbox';
import { format, formatDistanceToNow, isPast, isToday, parseISO } from 'date-fns';
import { Book, CheckCircle, Clock, AlertTriangle, ClipboardList, CalendarDays, PlusCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import Spinner from '@/components/Spinner';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

function StatCard({ title, value, icon: Icon, description }: { title: string, value: string | number, icon: React.ElementType, description?: string }) {
    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{title}</CardTitle>
                <Icon className="h-5 w-5 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{value}</div>
                {description && <p className="text-xs text-muted-foreground">{description}</p>}
            </CardContent>
        </Card>
    );
}


export default function DashboardPage() {
  const { student } = useStudent();
  const firestore = useFirestore();

  const subjectsQuery = useMemo(() => {
    if (!student || !firestore) return null;
    return query(collection(firestore, 'students', student.id, 'subjects'), orderBy('createdAt', 'desc'));
  }, [student, firestore]);

  const todosQuery = useMemo(() => {
    if (!student || !firestore) return null;
    return query(collection(firestore, 'students', student.id, 'todos'), orderBy('deadline', 'asc'));
  }, [student, firestore]);
  
  const scheduleRef = useMemo(() => {
    if (!student || !firestore) return null;
    return doc(firestore, 'students', student.id, 'schedule', 'main');
  }, [student, firestore]);

  const { data: subjects, isLoading: subjectsLoading } = useCollection<Subject>(subjectsQuery);
  const { data: todos, isLoading: todosLoading } = useCollection<Todo>(todosQuery);
  const { data: scheduleData, isLoading: scheduleLoading } = useDoc<StudySchedule>(scheduleRef);
  
  const loading = subjectsLoading || todosLoading || scheduleLoading;

  const { overallProgress, completedSubjects, totalTopics, totalSubjects } = useMemo(() => {
    if (!subjects) return { overallProgress: 0, completedSubjects: 0, totalTopics: 0, totalSubjects: 0 };
    if (subjects.length === 0) return { overallProgress: 0, completedSubjects: 0, totalTopics: 0, totalSubjects: 0 };
    const total = subjects.reduce((acc, s) => acc + s.topicCount, 0);
    const completed = subjects.reduce((acc, s) => acc + s.completedTopicCount, 0);
    const completedSubjectsCount = subjects.filter(s => s.topicCount > 0 && s.topicCount === s.completedTopicCount).length;
    return {
      overallProgress: total > 0 ? (completed / total) * 100 : 0,
      completedSubjects: completedSubjectsCount,
      totalTopics: total,
      totalSubjects: subjects.length,
    };
  }, [subjects]);

  const pendingTasks = useMemo(() => todos?.filter(t => !t.completed).length || 0, [todos]);

  const progressChartData = useMemo(() => subjects?.map(s => ({
    name: s.name,
    progress: s.topicCount > 0 ? (s.completedTopicCount / s.topicCount) * 100 : 0,
  })) || [], [subjects]);
  
  const overallChartData = useMemo(() => [
      { name: 'Completed', value: overallProgress },
      { name: 'Remaining', value: 100 - overallProgress },
  ], [overallProgress]);
  
  const todayStudyPlan = useMemo(() => {
    if (!scheduleData?.schedule) return null;
    const today = new Date();
    return scheduleData.schedule.find(day => isToday(parseISO(day.date)));
  }, [scheduleData]);

  if (loading) {
    return <div className="flex h-full items-center justify-center"><Spinner className="h-12 w-12" /></div>;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Subjects" value={totalSubjects} icon={Book} description={`${completedSubjects} completed`} />
        <StatCard title="Total Topics" value={totalTopics} icon={ClipboardList} description={`${subjects?.reduce((acc, s) => acc + s.completedTopicCount, 0) || 0} completed`} />
        <StatCard title="Completion Rate" value={`${overallProgress.toFixed(0)}%`} icon={CheckCircle} description="Across all subjects" />
        <StatCard title="Pending Tasks" value={pendingTasks} icon={AlertTriangle} description="Don't be lazy!" />
      </div>
      
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
            <CardHeader>
                <CardTitle>Study Progress</CardTitle>
                <CardDescription>Your progress across different subjects.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                    {(subjects?.length || 0) > 0 ? (
                        <ResponsiveContainer width="100%" height={250}>
                            <BarChart data={progressChartData} layout="vertical" margin={{ left: 10 }}>
                                <XAxis type="number" hide />
                                <YAxis dataKey="name" type="category" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} width={80}/>
                                <Tooltip
                                    contentStyle={{
                                        background: "hsl(var(--background))",
                                        border: "1px solid hsl(var(--border))",
                                        borderRadius: "var(--radius)",
                                    }}
                                    formatter={(value) => `${Number(value).toFixed(0)}%`}
                                />
                                <Bar dataKey="progress" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} background={{ fill: 'hsl(var(--secondary))', radius: 4 }} />
                            </BarChart>
                        </ResponsiveContainer>
                     ) : (
                        <div className="flex h-[250px] items-center justify-center text-center text-muted-foreground">
                           <p>No subject progress to show yet.</p>
                        </div>
                    )}
                </div>
                 <div className="md:col-span-1 flex flex-col items-center justify-center gap-2">
                     <ResponsiveContainer width="100%" height={150}>
                        <PieChart>
                             <Pie data={overallChartData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={40} outerRadius={60} fill="hsl(var(--primary))" labelLine={false} startAngle={90} endAngle={450}>
                                <Cell key="completed" fill="hsl(var(--primary))" />
                                <Cell key="remaining" fill="hsl(var(--secondary))" />
                             </Pie>
                             <Tooltip
                                contentStyle={{
                                    background: "hsl(var(--background))",
                                    border: "1px solid hsl(var(--border))",
                                    borderRadius: "var(--radius)",
                                }}
                            />
                        </PieChart>
                    </ResponsiveContainer>
                    <div className="text-center">
                        <p className="text-2xl font-bold">{overallProgress.toFixed(0)}%</p>
                        <p className="text-sm text-muted-foreground">Overall Progress</p>
                    </div>
                </div>
            </CardContent>
        </Card>
        
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
                <CardTitle>Today's Tasks</CardTitle>
                <CardDescription>What's on your plate for today.</CardDescription>
            </div>
            <Button asChild variant="secondary" size="sm">
               <Link href="/todo"><PlusCircle className="mr-2 h-4 w-4" /> Add Task</Link>
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {(todos?.length || 0) > 0 ? todos!.slice(0, 4).map(todo => (
                <div key={todo.id} className="flex items-start">
                  <Checkbox id={`todo-${todo.id}`} checked={todo.completed} className="mr-4 mt-1" disabled/>
                  <div className="grid gap-1">
                    <label
                      htmlFor={`todo-${todo.id}`}
                      className={cn("font-medium", todo.completed && "line-through text-muted-foreground")}
                    >
                      {todo.task}
                    </label>
                    <p className={cn("text-sm text-muted-foreground", todo.deadline && isPast(todo.deadline.toDate()) && !todo.completed && "text-destructive")}>
                      {todo.deadline && isPast(todo.deadline.toDate()) && !todo.completed ? 'Overdue' : ''}
                      {' '}{todo.deadline && format(todo.deadline.toDate(), 'p')}
                    </p>
                  </div>
                </div>
              )) : (
                <div className="flex h-[200px] items-center justify-center text-center text-muted-foreground">
                   <p>No tasks for today. Enjoy your break!</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

       <Card>
            <CardHeader>
                <CardTitle>Today's Study Plan</CardTitle>
                <CardDescription>Your AI-generated plan for today.</CardDescription>
            </CardHeader>
            <CardContent>
                {todayStudyPlan ? (
                    <div>
                        <div className="flex justify-between items-center text-sm text-muted-foreground mb-4">
                            <div className="flex items-center gap-2">
                                <CalendarDays className="h-4 w-4" />
                                <span>{format(parseISO(todayStudyPlan.date), 'EEEE, MMMM do')}</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <Clock className="h-4 w-4" />
                                <span>{todayStudyPlan.estimatedHours} hours planned</span>
                            </div>
                        </div>
                        <div className="space-y-3">
                            {todayStudyPlan.topics.map((topic, i) => (
                                <div key={i} className="flex items-center p-3 rounded-md bg-secondary/50">
                                    <Checkbox id={`plan-${i}`} className="mr-4" />
                                    <label htmlFor={`plan-${i}`}>{topic}</label>
                                </div>
                            ))}
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center text-center text-muted-foreground py-10">
                        <p className="mb-4">No study plan generated for today.</p>
                        <Button asChild variant="secondary">
                           <Link href="/schedule">Generate a Plan</Link>
                        </Button>
                    </div>
                )}
            </CardContent>
       </Card>
    </div>
  );
}
