'use client';

import { useMemo } from 'react';
import { useFirestore, useCollection } from '@/firebase';
import { useStudent } from '@/hooks/use-student';
import { collection, query, orderBy, limit, where } from 'firebase/firestore';
import type { Subject, Todo } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Checkbox } from '@/components/ui/checkbox';
import { formatDistanceToNow, isPast } from 'date-fns';
import { Book, CheckCircle, Clock, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import Spinner from '@/components/Spinner';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function DashboardPage() {
  const { student } = useStudent();
  const firestore = useFirestore();

  const subjectsQuery = useMemo(() => {
    if (!student || !firestore) return null;
    return query(collection(firestore, 'students', student.id, 'subjects'));
  }, [student, firestore]);

  const todosQuery = useMemo(() => {
    if (!student || !firestore) return null;
    return query(collection(firestore, 'students', student.id, 'todos'), orderBy('deadline', 'asc'));
  }, [student, firestore]);

  const { data: subjects, isLoading: subjectsLoading } = useCollection<Subject>(subjectsQuery);
  const { data: todos, isLoading: todosLoading } = useCollection<Todo>(todosQuery);
  
  const loading = subjectsLoading || todosLoading;

  const { overallProgress, completedSubjects, totalTopics } = useMemo(() => {
    if (!subjects) return { overallProgress: 0, completedSubjects: 0, totalTopics: 0 };
    if (subjects.length === 0) return { overallProgress: 0, completedSubjects: 0, totalTopics: 0 };
    const total = subjects.reduce((acc, s) => acc + s.topicCount, 0);
    const completed = subjects.reduce((acc, s) => acc + s.completedTopicCount, 0);
    const completedSubjectsCount = subjects.filter(s => s.topicCount > 0 && s.topicCount === s.completedTopicCount).length;
    return {
      overallProgress: total > 0 ? (completed / total) * 100 : 0,
      completedSubjects: completedSubjectsCount,
      totalTopics: total,
    };
  }, [subjects]);

  const overdueTasksCount = useMemo(() => {
    if (!todos) return 0;
    return todos.filter(t => !t.completed && t.deadline && isPast(t.deadline.toDate())).length;
  }, [todos]);

  const chartData = useMemo(() => subjects?.map(s => ({
    name: s.name,
    progress: s.topicCount > 0 ? (s.completedTopicCount / s.topicCount) * 100 : 0,
  })) || [], [subjects]);

  if (loading) {
    return <div className="flex h-full items-center justify-center"><Spinner className="h-12 w-12" /></div>;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Welcome back, {student?.name?.split(' ')[0]}!</h1>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overall Progress</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{overallProgress.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground">
              {subjects?.reduce((acc, s) => acc + s.completedTopicCount, 0) || 0} of {totalTopics} topics completed
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Subjects</CardTitle>
            <Book className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{subjects?.length || 0}</div>
            <p className="text-xs text-muted-foreground">
              {completedSubjects} completed
            </p>
          </CardContent>
        </Card>
         <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Upcoming Tasks</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{todos?.filter(t => !t.completed).length || 0}</div>
            <p className="text-xs text-muted-foreground">
              {todos?.length || 0} tasks in total
            </p>
          </CardContent>
        </Card>
        <Card className={cn(overdueTasksCount > 0 && "border-destructive text-destructive dark:border-destructive/50")}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overdue Tasks</CardTitle>
            <AlertTriangle className={cn("h-4 w-4", overdueTasksCount > 0 ? "text-destructive" : "text-muted-foreground")} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{overdueTasksCount}</div>
            <p className={cn("text-xs", overdueTasksCount > 0 ? "text-destructive/80" : "text-muted-foreground")}>
              Better get on those!
            </p>
          </CardContent>
        </Card>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Subject Progress</CardTitle>
            <CardDescription>Your completion rate for each subject.</CardDescription>
          </CardHeader>
          <CardContent className="pl-2">
            {(subjects?.length || 0) > 0 ? (
                <ResponsiveContainer width="100%" height={350}>
                <BarChart data={chartData}>
                    <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}%`} />
                    <Tooltip
                        contentStyle={{
                            background: "hsl(var(--background))",
                            border: "1px solid hsl(var(--border))",
                            borderRadius: "var(--radius)",
                        }}
                    />
                    <Bar dataKey="progress" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
                </ResponsiveContainer>
            ) : (
                <div className="flex h-[350px] items-center justify-center text-center text-muted-foreground">
                  <div>
                    <p className="mb-2">No subject progress to show yet.</p>
                    <Button asChild variant="secondary">
                      <Link href="/subjects">Add a Subject</Link>
                    </Button>
                  </div>
                </div>
            )}
          </CardContent>
        </Card>
        <Card className="col-span-4 lg:col-span-3">
          <CardHeader>
            <CardTitle>Upcoming To-Dos</CardTitle>
            <CardDescription>Your next 5 tasks.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {(todos?.length || 0) > 0 ? todos!.slice(0, 5).map(todo => (
                <div key={todo.id} className="flex items-center">
                  <Checkbox id={`todo-${todo.id}`} checked={todo.completed} className="mr-4" disabled/>
                  <div className="grid gap-1">
                    <label
                      htmlFor={`todo-${todo.id}`}
                      className={cn("font-medium", todo.completed && "line-through text-muted-foreground")}
                    >
                      {todo.task}
                    </label>
                    <p className={cn("text-sm text-muted-foreground", todo.deadline && isPast(todo.deadline.toDate()) && !todo.completed && "text-destructive")}>
                      {todo.deadline && isPast(todo.deadline.toDate()) && !todo.completed ? 'Overdue ' : ''}
                      {todo.deadline && formatDistanceToNow(todo.deadline.toDate(), { addSuffix: true })}
                    </p>
                  </div>
                </div>
              )) : (
                <div className="flex h-[200px] items-center justify-center text-center text-muted-foreground">
                  <div>
                    <p className="mb-2">You're all caught up!</p>
                    <Button asChild variant="secondary">
                       <Link href="/todo">Add a Task</Link>
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
