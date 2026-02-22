'use client';

import { useState, type FormEvent, useMemo } from 'react';
import { useFirestore, useCollection } from '@/firebase';
import { useStudent } from '@/hooks/use-student';
import { collection, query, addDoc, doc, updateDoc, deleteDoc, writeBatch, Timestamp, orderBy, where } from 'firebase/firestore';
import type { Subject, Topic } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { PlusCircle, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"


const AddSubjectForm = ({ studentId }: { studentId: string }) => {
    const [subjectName, setSubjectName] = useState('');
    const [difficulty, setDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');
    const { toast } = useToast();
    const [open, setOpen] = useState(false);
    const firestore = useFirestore();

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!subjectName.trim() || !firestore) return;
        try {
            await addDoc(collection(firestore, 'students', studentId, 'subjects'), {
                name: subjectName,
                createdAt: Timestamp.now(),
                topicCount: 0,
                completedTopicCount: 0,
                difficulty,
            });
            setSubjectName('');
            setDifficulty('Medium');
            toast({ title: "Success", description: "Subject added." });
            setOpen(false);
        } catch (error) {
            toast({ variant: "destructive", title: "Error", description: "Could not add subject." });
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button>
                    <PlusCircle className="mr-2 h-4 w-4" /> Add Subject
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Add New Subject</DialogTitle>
                    <DialogDescription>
                        What new subject are you taking on?
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="name" className="text-right">Name</Label>
                        <Input id="name" value={subjectName} onChange={e => setSubjectName(e.target.value)} className="col-span-3" placeholder="e.g. Quantum Physics" />
                    </div>
                     <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="difficulty" className="text-right">Difficulty</Label>
                         <Select onValueChange={(value: 'Easy' | 'Medium' | 'Hard') => setDifficulty(value)} defaultValue={difficulty}>
                            <SelectTrigger className="col-span-3">
                                <SelectValue placeholder="Select difficulty" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Easy">Easy</SelectItem>
                                <SelectItem value="Medium">Medium</SelectItem>
                                <SelectItem value="Hard">Hard</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <DialogFooter>
                        <Button type="submit">Add Subject</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};


const TopicList = ({ subject, studentId }: { subject: Subject, studentId: string }) => {
    const [newTopicName, setNewTopicName] = useState('');
    const { toast } = useToast();
    const firestore = useFirestore();

    const topicsQuery = useMemo(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'students', studentId, 'topics'), where('subjectId', '==', subject.id), orderBy('createdAt', 'asc'));
    }, [firestore, studentId, subject.id]);

    const { data: topics } = useCollection<Topic>(topicsQuery);

    const handleAddTopic = async (e: FormEvent) => {
        e.preventDefault();
        if (!newTopicName.trim() || !firestore) return;

        const batch = writeBatch(firestore);
        const topicRef = doc(collection(firestore, 'students', studentId, 'topics'));
        batch.set(topicRef, {
            subjectId: subject.id,
            name: newTopicName,
            completed: false,
            createdAt: Timestamp.now(),
            completedAt: null,
        });

        const subjectRef = doc(firestore, 'students', studentId, 'subjects', subject.id);
        batch.update(subjectRef, {
            topicCount: subject.topicCount + 1,
        });

        await batch.commit();
        setNewTopicName('');
    };

    const handleToggleTopic = async (topic: Topic) => {
        if (!firestore) return;
        const batch = writeBatch(firestore);
        const topicRef = doc(firestore, 'students', studentId, 'topics', topic.id);
        batch.update(topicRef, {
            completed: !topic.completed,
            completedAt: !topic.completed ? Timestamp.now() : null,
        });

        const subjectRef = doc(firestore, 'students', studentId, 'subjects', subject.id);
        batch.update(subjectRef, {
            completedTopicCount: topic.completed ? subject.completedTopicCount - 1 : subject.completedTopicCount + 1,
        });

        await batch.commit();
    };
    
    const handleDeleteTopic = async (topic: Topic) => {
        if (!firestore) return;
        const batch = writeBatch(firestore);
        const topicRef = doc(firestore, 'students', studentId, 'topics', topic.id);
        batch.delete(topicRef);
        
        const subjectRef = doc(firestore, 'students', studentId, 'subjects', subject.id);
        batch.update(subjectRef, {
           topicCount: subject.topicCount -1,
           completedTopicCount: topic.completed ? subject.completedTopicCount - 1 : subject.completedTopicCount,
        });
        
        await batch.commit();
        toast({description: `Topic "${topic.name}" deleted.`})
    }


    return (
        <div className="pl-4 pt-2">
            <div className="space-y-2 mb-4">
                {topics?.map(topic => (
                    <div key={topic.id} className="flex items-center justify-between p-2 rounded-md hover:bg-muted/50">
                        <div className="flex items-center">
                            <Checkbox
                                id={`topic-${topic.id}`}
                                checked={topic.completed}
                                onCheckedChange={() => handleToggleTopic(topic)}
                                className="mr-3"
                            />
                            <label htmlFor={`topic-${topic.id}`} className={topic.completed ? 'line-through text-muted-foreground' : ''}>
                                {topic.name}
                            </label>
                        </div>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleDeleteTopic(topic)}>
                            <Trash2 className="h-4 w-4 text-muted-foreground"/>
                        </Button>
                    </div>
                ))}
            </div>
            <form onSubmit={handleAddTopic} className="flex gap-2">
                <Input
                    value={newTopicName}
                    onChange={(e) => setNewTopicName(e.target.value)}
                    placeholder="Add a new topic"
                />
                <Button type="submit" variant="secondary">Add</Button>
            </form>
        </div>
    );
};


export default function SubjectsPage() {
    const { student } = useStudent();
    const firestore = useFirestore();
    const { toast } = useToast();

    const subjectsQuery = useMemo(() => {
        if (!student || !firestore) return null;
        return query(collection(firestore, 'students', student.id, 'subjects'), orderBy('createdAt', 'desc'));
    }, [student, firestore]);

    const { data: subjects } = useCollection<Subject>(subjectsQuery);

    const handleDeleteSubject = async (subjectId: string, subjectName: string) => {
        if (!firestore || !student) return;
        // This is a more complex operation - we need to delete the subject and all its topics.
        // For simplicity, we'll just delete the subject doc for now.
        // In a real app, use a Cloud Function to delete subcollections.
        await deleteDoc(doc(firestore, 'students', student.id, 'subjects', subjectId));
        toast({ title: "Success", description: `Subject "${subjectName}" deleted.` });
    };

    return (
        <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold">Subjects</h1>
                {student && <AddSubjectForm studentId={student.id} />}
            </div>
            
            <Card>
                <CardHeader>
                    <CardTitle>Your Subjects</CardTitle>
                    <CardDescription>Manage your subjects and topics here.</CardDescription>
                </CardHeader>
                <CardContent>
                    {subjects && subjects.length > 0 ? (
                        <Accordion type="single" collapsible className="w-full">
                            {subjects.map(subject => {
                                const progress = subject.topicCount > 0 ? (subject.completedTopicCount / subject.topicCount) * 100 : 0;
                                return (
                                    <AccordionItem key={subject.id} value={subject.id}>
                                        <AccordionTrigger>
                                            <div className="flex flex-col text-left w-full pr-4">
                                                <div className="flex justify-between items-center">
                                                    <span>{subject.name}</span>
                                                    <span className="text-sm text-muted-foreground">
                                                        {subject.completedTopicCount} / {subject.topicCount} topics
                                                    </span>
                                                </div>
                                                <Progress value={progress} className="h-2 mt-2" />
                                            </div>
                                        </AccordionTrigger>
                                        <AccordionContent>
                                            {student && <TopicList subject={subject} studentId={student.id} />}
                                        </AccordionContent>
                                    </AccordionItem>
                                );
                            })}
                        </Accordion>
                    ) : (
                        <div className="text-center text-muted-foreground p-8">
                            You haven't added any subjects yet.
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
