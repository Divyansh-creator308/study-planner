'use client';

import { useMemo } from 'react';
import { useCollection } from '@/firebase';
import { useStudent } from '@/hooks/use-student';
import { collection, query, doc } from 'firebase/firestore';
import type { Subject, Chapter } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { BookCopy, CheckCircle, BookOpen, Sigma, AlertTriangle } from 'lucide-react';
import Spinner from '@/components/Spinner';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useFirestore, useDoc } from '@/firebase';
import { format } from 'date-fns';

function StatCard({ title, value, icon: Icon, description }: { title: string, value: string | number, icon: React.ElementType, description?: string }) {
    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{title}</CardTitle>
                <Icon className="h-5 w-5 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-3xl font-bold">{value}</div>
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
    return query(collection(firestore, 'students', student.id, 'subjects'));
  }, [student, firestore]);

  const chaptersQuery = useMemo(() => {
    if (!student || !firestore) return null;
    return query(collection(firestore, 'students', student.id, 'topics'));
  }, [student, firestore]);

  const { data: subjects, isLoading: subjectsLoading } = useCollection<Subject>(subjectsQuery);
  const { data: chapters, isLoading: chaptersLoading } = useCollection<Chapter>(chaptersQuery);

  const loading = subjectsLoading || chaptersLoading;

  const {
    overallProgress,
    totalChapters,
    totalSubjects,
    highPriorityTopics,
  } = useMemo(() => {
    if (!subjects || !chapters) {
      return { overallProgress: 0, totalChapters: 0, totalSubjects: 0, highPriorityTopics: 0 };
    }

    const total = chapters.length;
    const completed = chapters.filter(c => c.status === 'Completed').length;
    const highPriority = chapters.filter(c => c.priority === 'High' && c.status !== 'Completed').length;
    
    return {
      overallProgress: total > 0 ? (completed / total) * 100 : 0,
      totalChapters: total,
      totalSubjects: subjects.length,
      highPriorityTopics: highPriority,
    };
  }, [subjects, chapters]);

  const subjectProgressChartData = useMemo(() => {
    if (!subjects || !chapters) return [];
    return subjects.map((subject, index) => {
      const subjectChapters = chapters.filter(c => c.subjectId === subject.id);
      const completedCount = subjectChapters.filter(c => c.status === 'Completed').length;
      const progress = subjectChapters.length > 0 ? (completedCount / subjectChapters.length) * 100 : 0;
      return { 
          name: subject.name, 
          progress,
          fill: `hsl(var(--chart-${(index % 5) + 1}))`
      };
    });
  }, [subjects, chapters]);
  
  const overallChartData = useMemo(() => [
      { name: 'Completed', value: overallProgress },
      { name: 'Remaining', value: 100 - overallProgress },
  ], [overallProgress]);
  
  const chapterStatusDistribution = useMemo(() => {
    if (!chapters) return [];
    const completed = chapters.filter(c => c.status === 'Completed').length;
    const inProgress = chapters.filter(c => c.status === 'In Progress').length;
    const notStarted = chapters.filter(c => c.status === 'Not Started').length;
    return [
      { name: 'Completed', value: completed, fill: 'hsl(var(--chart-2))' },
      { name: 'In Progress', value: inProgress, fill: 'hsl(var(--chart-3))' },
      { name: 'Not Started', value: notStarted, fill: 'hsl(var(--muted))' },
    ];
  }, [chapters]);

  if (loading) {
    return <div className="flex h-full items-center justify-center"><Spinner className="h-12 w-12" /></div>;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Subjects" value={totalSubjects} icon={BookCopy} />
        <StatCard title="Total Topics" value={totalChapters} icon={BookOpen} />
        <StatCard title="Completion Rate" value={`${overallProgress.toFixed(0)}%`} icon={CheckCircle}/>
        <StatCard title="High Priority" value={highPriorityTopics} icon={AlertTriangle} description="Pending high-priority topics."/>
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
                            <BarChart data={subjectProgressChartData} layout="vertical" margin={{ left: 10 }}>
                                <XAxis type="number" hide />
                                <YAxis dataKey="name" type="category" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} width={80}/>
                                <Tooltip
                                    cursor={{fill: 'hsl(var(--secondary))'}}
                                    contentStyle={{
                                        background: "hsl(var(--background))",
                                        border: "1px solid hsl(var(--border))",
                                        borderRadius: "var(--radius)",
                                    }}
                                    formatter={(value) => `${Number(value).toFixed(0)}%`}
                                />
                                <Bar dataKey="progress" radius={[0, 4, 4, 0]} background={{ fill: 'hsl(var(--secondary))', radius: 4 }} barSize={12}>
                                  {subjectProgressChartData.map((entry) => (
                                    <Cell key={`cell-${entry.name}`} fill={entry.fill} />
                                  ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                     ) : (
                        <div className="flex h-[250px] flex-col gap-3 items-center justify-center text-center text-muted-foreground bg-secondary/50 rounded-lg">
                           <div className="rounded-full bg-primary/10 p-3">
                             <BookCopy className="h-8 w-8 text-primary"/>
                           </div>
                           <p className="font-medium text-lg">No Subjects Added</p>
                           <p className="text-sm max-w-xs mx-auto">Get started by adding your first subject and its chapters to begin tracking your study progress.</p>
                           <Button asChild variant="default" size="sm" className="mt-2">
                                <Link href="/subjects">Add Subject</Link>
                           </Button>
                        </div>
                    )}
                </div>
                 <div className="md:col-span-1 flex flex-col items-center justify-center gap-2 border-t md:border-t-0 md:border-l pt-4 md:pt-0">
                     <ResponsiveContainer width="100%" height={150}>
                        <PieChart>
                             <Pie data={overallChartData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={45} outerRadius={60} strokeWidth={2} startAngle={90} endAngle={450}>
                                <Cell key="completed" fill="hsl(var(--primary))" stroke="hsl(var(--primary))" />
                                <Cell key="remaining" fill="hsl(var(--secondary))" stroke="hsl(var(--border))"/>
                             </Pie>
                        </PieChart>
                    </ResponsiveContainer>
                    <div className="text-center -mt-4">
                        <p className="text-3xl font-bold">{overallProgress.toFixed(0)}%</p>
                        <p className="text-sm text-muted-foreground">Overall Progress</p>
                    </div>
                </div>
            </CardContent>
        </Card>
        
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Analytics</CardTitle>
            <CardDescription>Chapter Status Distribution</CardDescription>
          </CardHeader>
          <CardContent>
             {(chapters?.length || 0) > 0 ? (
                 <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                        <Pie data={chapterStatusDistribution} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                          {chapterStatusDistribution.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.fill} />
                          ))}
                        </Pie>
                        <Tooltip
                            cursor={{fill: 'hsl(var(--secondary))'}}
                            contentStyle={{
                                background: "hsl(var(--background))",
                                border: "1px solid hsl(var(--border))",
                                borderRadius: "var(--radius)",
                            }}
                        />
                        <Legend iconType="circle" />
                    </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex flex-col items-center justify-center text-center text-muted-foreground h-[250px] bg-secondary/50 rounded-lg">
                    <div className="rounded-full bg-primary/10 p-3">
                        <Sigma className="h-8 w-8 text-primary"/>
                    </div>
                    <p className="font-medium text-lg mt-3">No Data for Analytics</p>
                    <p className="text-sm max-w-xs mx-auto">Start completing chapters and get insights into your study patterns.</p>
                </div>
              )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
