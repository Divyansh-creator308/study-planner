'use client';

import { useState, type FormEvent, useMemo, useEffect } from 'react';
import { useFirestore, useCollection } from '@/firebase';
import { useStudent } from '@/hooks/use-student';
import { collection, query, addDoc, doc, updateDoc, deleteDoc, writeBatch, Timestamp, where, getDocs, orderBy } from 'firebase/firestore';
import type { Subject, Chapter, ChapterPriority, ChapterStatus, ChapterDifficulty } from '@/lib/types';
import { studyMateSeedData, SeedSubject } from '@/lib/seed-data';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { PlusCircle, Trash2, Edit, BookMarked, ChevronDown, BrainCircuit, FilePlus } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import Spinner from '@/components/Spinner';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectGroup, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Skeleton } from '@/components/ui/skeleton';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

const AddSubjectForm = ({ studentId, existingSubjects }: { studentId: string, existingSubjects: Subject[] }) => {
    const [selectedSubjectKey, setSelectedSubjectKey] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const { toast } = useToast();
    const [open, setOpen] = useState(false);
    const firestore = useFirestore();

    const availableSubjects = useMemo(() => {
        const existingNames = existingSubjects.map(s => s.name.toLowerCase());
        return Object.entries(studyMateSeedData).filter(([key, subject]) => !existingNames.includes(subject.name.toLowerCase()));
    }, [existingSubjects]);

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!firestore || !selectedSubjectKey) {
            toast({ variant: "destructive", title: "Error", description: "Please select a subject." });
            return;
        }
        setIsLoading(true);

        const subjectData = (studyMateSeedData as Record<string, SeedSubject>)[selectedSubjectKey];
        if (existingSubjects.some(s => s.name.toLowerCase() === subjectData.name.toLowerCase())) {
            toast({ variant: "destructive", title: "Subject Exists", description: `You have already added "${subjectData.name}".` });
            setIsLoading(false);
            return;
        }

        const batch = writeBatch(firestore);
        const subjectRef = doc(collection(firestore, 'students', studentId, 'subjects'));
        
        const subjectDocData = {
            name: subjectData.name,
            chapterCount: subjectData.chapters.length,
            completedChapterCount: 0,
            createdAt: Timestamp.now(),
        };
        batch.set(subjectRef, subjectDocData);

        const chaptersCollectionRef = collection(firestore, 'students', studentId, 'topics');
        subjectData.chapters.forEach(chapterName => {
            const chapterRef = doc(chaptersCollectionRef);
            batch.set(chapterRef, {
                subjectId: subjectRef.id,
                name: chapterName,
                status: 'Not Started',
                priority: 'Medium',
                difficulty: 'Medium',
                revisionCount: 0,
                lastStudied: null,
                createdAt: Timestamp.now(),
            });
        });

        batch.commit()
            .then(() => {
                toast({ title: "Success", description: `Added "${subjectData.name}" and its ${subjectData.chapters.length} chapters.` });
                setSelectedSubjectKey(null);
                setOpen(false);
            })
            .catch((error) => {
                const permissionError = new FirestorePermissionError({
                    path: subjectRef.path,
                    operation: 'create',
                    requestResourceData: subjectDocData,
                });
                errorEmitter.emit('permission-error', permissionError);
                toast({ variant: "destructive", title: "Error", description: "Could not add subject." });
            })
            .finally(() => {
                setIsLoading(false);
            });
    };
    
    const handleOpenChange = (isOpen: boolean) => {
        if (!isOpen) {
            setSelectedSubjectKey(null);
        }
        setOpen(isOpen);
    }

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>
                <Button>
                    <PlusCircle className="mr-2 h-4 w-4" /> Add Subject
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Add New Subject</DialogTitle>
                    <DialogDescription>
                        Choose a predefined subject to automatically add all its chapters.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="grid gap-4 py-4">
                     <Select onValueChange={setSelectedSubjectKey} value={selectedSubjectKey || ''}>
                        <SelectTrigger id="subject">
                            <SelectValue placeholder="Select a subject..." />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectGroup>
                                <SelectLabel>Predefined Subjects</SelectLabel>
                                {availableSubjects.map(([key, subject]) => (
                                    <SelectItem key={key} value={key}>{subject.name}</SelectItem>
                                ))}
                            </SelectGroup>
                        </SelectContent>
                    </Select>
                    
                    <DialogFooter>
                        <Button type="submit" disabled={isLoading || !selectedSubjectKey}>
                            {isLoading && <Spinner className="mr-2 h-4 w-4 animate-spin" />}
                            Add Subject
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};

const AddChapterForm = ({ studentId, subjectId, onChapterAdded }: { studentId: string; subjectId: string; onChapterAdded: () => void }) => {
    const [name, setName] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const { toast } = useToast();
    const firestore = useFirestore();

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!firestore || !name.trim()) {
            toast({ variant: "destructive", title: "Error", description: "Chapter name cannot be empty." });
            return;
        }
        setIsLoading(true);

        const newChapterData = {
            subjectId: subjectId,
            name: name,
            status: 'Not Started' as ChapterStatus,
            priority: 'Medium' as ChapterPriority,
            difficulty: 'Medium' as ChapterDifficulty,
            revisionCount: 0,
            lastStudied: null,
            createdAt: Timestamp.now(),
        };

        const chaptersCollectionRef = collection(firestore, 'students', studentId, 'topics');
        
        addDoc(chaptersCollectionRef, newChapterData)
            .then(() => {
                onChapterAdded();
                toast({ title: "Success", description: `Added new chapter: "${name}".` });
                setName('');
                setIsOpen(false);
            })
            .catch(error => {
                const permissionError = new FirestorePermissionError({
                    path: chaptersCollectionRef.path,
                    operation: 'create',
                    requestResourceData: newChapterData,
                });
                errorEmitter.emit('permission-error', permissionError);
                toast({ variant: "destructive", title: "Error", description: "Could not add chapter." });
            })
            .finally(() => {
                setIsLoading(false);
            });
    };
    
    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm"><FilePlus className="h-4 w-4 mr-2"/> Add Chapter</Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Add New Chapter</DialogTitle>
                    <DialogDescription>Enter the name for the new chapter.</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit}>
                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="name" className="text-right">Name</Label>
                            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} className="col-span-3" placeholder="e.g. Introduction to Algebra" />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button type="submit" disabled={isLoading}>
                           {isLoading && <Spinner className="mr-2 h-4 w-4" />}
                           Save Chapter
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};


const statusVariant: { [key in ChapterStatus]: 'success' | 'warning' | 'outline' } = {
    'Not Started': 'outline',
    'In Progress': 'warning',
    'Completed': 'success'
}

const ChapterSkeleton = () => (
    <div className="flex items-center justify-between p-3 rounded-lg border">
        <div className="flex items-center flex-1 min-w-0">
            <Skeleton className="h-5 w-5 mr-4 rounded-sm" />
            <div className="flex-1 min-w-0">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-1 mt-1.5 w-1/2" />
            </div>
        </div>
        <div className="flex items-center gap-2 ml-4">
            <Skeleton className="h-8 w-28 hidden sm:block" />
            <Skeleton className="h-8 w-28" />
            <Skeleton className="h-8 w-28" />
            <Skeleton className="h-8 w-8" />
        </div>
    </div>
);


const ChapterItem = ({ chapter, onUpdate, onDelete }: { chapter: Chapter, onUpdate: (id: string, data: Partial<Chapter>) => void, onDelete: (id: string) => void }) => {
    
    const handleStatusChange = (checked: boolean) => {
        let newStatus: ChapterStatus = 'Not Started';
        if (checked) {
            newStatus = 'Completed';
        } else if (chapter.status === 'Completed') {
            newStatus = 'In Progress';
        }
        onUpdate(chapter.id, { status: newStatus, lastStudied: newStatus === 'Completed' ? Timestamp.now() : null });
    };

    const handlePriorityChange = (priority: ChapterPriority) => {
        onUpdate(chapter.id, { priority });
    };
    
    const handleDifficultyChange = (difficulty: ChapterDifficulty) => {
        onUpdate(chapter.id, { difficulty });
    };

    const progress = chapter.status === 'Completed' ? 100 : chapter.status === 'In Progress' ? 50 : 0;

    return (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors group border">
            <div className="flex items-center flex-1 min-w-0">
                <Checkbox
                    id={`chapter-${chapter.id}`}
                    checked={chapter.status === 'Completed'}
                    onCheckedChange={handleStatusChange}
                    className="mr-4 h-5 w-5"
                />
                <div className="flex-1 min-w-0">
                    <label
                        htmlFor={`chapter-${chapter.id}`}
                        className={cn('font-medium truncate block cursor-pointer', chapter.status === 'Completed' && 'line-through text-muted-foreground')}
                    >
                        {chapter.name}
                    </label>
                    <Progress value={progress} className="h-1 mt-1.5 w-full max-w-xs" />
                </div>
            </div>
            <div className="flex items-center gap-2 mt-3 sm:mt-0 sm:ml-4 flex-wrap">
                 <Badge variant={statusVariant[chapter.status]} className="w-full justify-center sm:w-28 ">{chapter.status}</Badge>

                <Popover>
                    <PopoverTrigger asChild>
                         <Button variant="outline" size="sm" className="flex-1 sm:flex-none sm:w-28 justify-between hover:bg-accent focus:ring-1 ring-ring">
                            {chapter.priority}
                            <ChevronDown className="h-4 w-4 opacity-50 ml-2"/>
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-32 p-0">
                        <Command>
                            <CommandList>
                                <CommandGroup>
                                    {(['High', 'Medium', 'Low'] as ChapterPriority[]).map(p => (
                                        <CommandItem key={p} onSelect={() => handlePriorityChange(p)}>
                                            {p}
                                        </CommandItem>
                                    ))}
                                </CommandGroup>
                            </CommandList>
                        </Command>
                    </PopoverContent>
                </Popover>
                
                <Popover>
                    <PopoverTrigger asChild>
                         <Button variant="outline" size="sm" className="flex-1 sm:flex-none sm:w-28 justify-between hover:bg-accent focus:ring-1 ring-ring">
                            {chapter.difficulty}
                            <ChevronDown className="h-4 w-4 opacity-50 ml-2"/>
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-32 p-0">
                        <Command>
                            <CommandList>
                                <CommandGroup>
                                    {(['Hard', 'Medium', 'Easy'] as ChapterDifficulty[]).map(d => (
                                        <CommandItem key={d} onSelect={() => handleDifficultyChange(d)}>
                                            {d}
                                        </CommandItem>
                                    ))}
                                </CommandGroup>
                            </CommandList>
                        </Command>
                    </PopoverContent>
                </Popover>

                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors">
                            <Trash2 className="h-4 w-4"/>
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                                This will permanently delete the chapter "{chapter.name}". This action cannot be undone.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => onDelete(chapter.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </div>
    )
}

export default function SubjectsPage() {
    const { student } = useStudent();
    const firestore = useFirestore();
    const { toast } = useToast();
    const [activeSubjectId, setActiveSubjectId] = useState<string | null>(null);
    const [filter, setFilter] = useState('All');
    
    const subjectsQuery = useMemo(() => {
        if (!student || !firestore) return null;
        return query(collection(firestore, 'students', student.id, 'subjects'), orderBy('createdAt', 'desc'));
    }, [student, firestore]);

    const { data: subjects, isLoading: subjectsLoading } = useCollection<Subject>(subjectsQuery);

    const chaptersQuery = useMemo(() => {
        if (!student || !firestore || !activeSubjectId) return null;
        return query(collection(firestore, 'students', student.id, 'topics'), where('subjectId', '==', activeSubjectId), orderBy('createdAt', 'asc'));
    }, [student, firestore, activeSubjectId]);
    
    const { data: chapters, isLoading: chaptersLoading } = useCollection<Chapter>(chaptersQuery);
    
    useEffect(() => {
        if (!activeSubjectId && subjects && subjects.length > 0) {
            setActiveSubjectId(subjects[0].id);
        }
    }, [subjects, activeSubjectId]);

    const activeSubject = useMemo(() => subjects?.find(s => s.id === activeSubjectId), [subjects, activeSubjectId]);
    
    const { progress, inProgressCount, notStartedCount, coveragePhase } = useMemo(() => {
        if (!chapters || !activeSubject) return { progress: 0, inProgressCount: 0, notStartedCount: 0, coveragePhase: 'Foundation' };
        const completed = chapters.filter(c => c.status === 'Completed').length;
        const inProgress = chapters.filter(c => c.status === 'In Progress').length;
        const total = chapters.length;
        const prog = total > 0 ? (completed / total) * 100 : 0;
        let phase:string = 'Foundation';
        if (prog > 85) phase = 'Exam Ready';
        else if (prog > 60) phase = 'Strong';
        else if (prog > 25) phase = 'Developing';

        return { progress: prog, inProgressCount: inProgress, notStartedCount: chapters.length - completed - inProgress, coveragePhase: phase };
    }, [chapters, activeSubject]);

    const filteredChapters = useMemo(() => {
        if (!chapters) return [];
        if (filter === 'All') return chapters;
        if (filter === 'High Priority') return chapters.filter(c => c.priority === 'High' && c.status !== 'Completed');
        return chapters.filter(c => c.status === filter);
    }, [chapters, filter]);
    
    const handleChapterAdded = () => {
        if(!firestore || !student || !activeSubjectId || !activeSubject) return;
        const subjectRef = doc(firestore, 'students', student.id, 'subjects', activeSubjectId);
        const newChapterCount = activeSubject.chapterCount + 1;
        updateDoc(subjectRef, { chapterCount: newChapterCount })
            .catch(async (serverError) => {
                const permissionError = new FirestorePermissionError({
                    path: subjectRef.path,
                    operation: 'update',
                    requestResourceData: { chapterCount: newChapterCount },
                });
                errorEmitter.emit('permission-error', permissionError);
                toast({ variant: 'destructive', title: 'Error', description: 'Could not update subject chapter count.' });
            });
    }

    const handleUpdateChapter = (chapterId: string, data: Partial<Chapter>) => {
        if (!firestore || !student || !activeSubjectId) return;
        const chapterRef = doc(firestore, 'students', student.id, 'topics', chapterId);
    
        updateDoc(chapterRef, data)
            .then(() => {
                if (data.status) {
                    const subjectRef = doc(firestore, 'students', student.id, 'subjects', activeSubjectId);
                    getDocs(query(collection(firestore, 'students', student.id, 'topics'), where('subjectId', '==', activeSubjectId)))
                        .then(chaptersSnapshot => {
                            const completedCount = chaptersSnapshot.docs.filter(d => d.data().status === 'Completed').length;
                            updateDoc(subjectRef, { completedChapterCount: completedCount })
                                .catch(err => {
                                    const permissionError = new FirestorePermissionError({ path: subjectRef.path, operation: 'update', requestResourceData: { completedChapterCount } });
                                    errorEmitter.emit('permission-error', permissionError);
                                    toast({ variant: "destructive", title: "Update Failed", description: "Could not update subject progress." });
                                });
                        })
                        .catch(err => {
                            const permissionError = new FirestorePermissionError({ path: `students/${student.id}/topics`, operation: 'list' });
                            errorEmitter.emit('permission-error', permissionError);
                            toast({ variant: "destructive", title: "Update Failed", description: "Could not read chapters." });
                        });
                }
            })
            .catch(err => {
                const permissionError = new FirestorePermissionError({ path: chapterRef.path, operation: 'update', requestResourceData: data });
                errorEmitter.emit('permission-error', permissionError);
                toast({ variant: "destructive", title: "Update Failed", description: "Could not update chapter." });
            });
    };

    const handleDeleteChapter = (chapterId: string) => {
        if (!firestore || !student || !activeSubjectId || !activeSubject) return;
        const chapterToDelete = chapters?.find(c => c.id === chapterId);

        const batch = writeBatch(firestore);
        const chapterRef = doc(firestore, 'students', student.id, 'topics', chapterId);
        batch.delete(chapterRef);
        
        const subjectRef = doc(firestore, 'students', student.id, 'subjects', activeSubjectId);
        batch.update(subjectRef, {
           chapterCount: activeSubject.chapterCount - 1,
           completedChapterCount: chapterToDelete?.status === 'Completed' ? activeSubject.completedChapterCount - 1 : activeSubject.completedChapterCount,
        });
        
        batch.commit()
            .then(() => {
                toast({description: `Chapter "${chapterToDelete?.name}" deleted.`})
            })
            .catch(err => {
                const permissionError = new FirestorePermissionError({ path: chapterRef.path, operation: 'delete' });
                errorEmitter.emit('permission-error', permissionError);
                toast({ variant: "destructive", title: "Deletion Failed", description: "Could not delete chapter." });
            });
    };
    
    const handleDeleteSubject = async () => {
        if (!firestore || !student || !activeSubjectId) return;

        try {
            const topicsSnapshot = await getDocs(query(collection(firestore, 'students', student.id, 'topics'), where('subjectId', '==', activeSubjectId)));
            
            const batch = writeBatch(firestore);
            const subjectRef = doc(firestore, 'students', student.id, 'subjects', activeSubjectId);
            batch.delete(subjectRef);

            topicsSnapshot.forEach(topicDoc => batch.delete(topicDoc.ref));
            
            batch.commit()
                .then(() => {
                    toast({ title: "Success", description: `Subject and all its chapters have been deleted.` });
                    const remainingSubjects = subjects?.filter(s => s.id !== activeSubjectId) || [];
                    setActiveSubjectId(remainingSubjects.length > 0 ? remainingSubjects[0].id : null);
                })
                .catch(error => {
                    const permissionError = new FirestorePermissionError({
                        path: subjectRef.path,
                        operation: 'delete',
                    });
                    errorEmitter.emit('permission-error', permissionError);
                    toast({ variant: "destructive", title: "Error", description: "Could not delete subject." });
                });
        } catch (error) {
            const permissionError = new FirestorePermissionError({
                path: `students/${student.id}/topics`,
                operation: 'list',
            });
            errorEmitter.emit('permission-error', permissionError);
            toast({ variant: "destructive", title: "Error", description: "Could not read topics to delete subject." });
        }
    };

    if (subjectsLoading) {
        return <div className="flex justify-center items-center h-40"><Spinner /></div>;
    }

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    {subjects && subjects.length > 0 ? (
                         <Select onValueChange={setActiveSubjectId} value={activeSubjectId || ''}>
                            <SelectTrigger className="w-full sm:w-[280px] text-lg font-semibold h-11">
                                <SelectValue placeholder="Select a subject..." />
                            </SelectTrigger>
                            <SelectContent>
                                {subjects.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    ): <h1 className="text-2xl font-semibold">Subjects</h1>}
                </div>
                {student && <AddSubjectForm studentId={student.id} existingSubjects={subjects || []} />}
            </div>
            
            {activeSubject && student ? (
            <Card>
                <CardHeader>
                    <div className="flex flex-wrap justify-between items-start gap-4">
                        <div>
                            <CardTitle>{activeSubject.name}</CardTitle>
                            <CardDescription>Your centralized hub for managing chapters and tracking progress.</CardDescription>
                        </div>
                         <div className="flex gap-2">
                             <AddChapterForm studentId={student.id} subjectId={activeSubject.id} onChapterAdded={handleChapterAdded} />
                             <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button variant="destructive" size="sm"><Trash2 className="h-4 w-4 mr-2"/> Delete Subject</Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                        <AlertDialogDescription>This will permanently delete the subject "{activeSubject.name}" and all of its chapters. This action cannot be undone.</AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction onClick={handleDeleteSubject} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete Subject</AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                         </div>
                    </div>

                    <div className="mt-6">
                        <Progress value={progress} className="h-2"/>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4 text-center">
                            <div><p className="font-bold text-2xl">{activeSubject.chapterCount}</p><p className="text-sm text-muted-foreground">Total Chapters</p></div>
                            <div><p className="font-bold text-2xl text-green-500">{activeSubject.completedChapterCount}</p><p className="text-sm text-muted-foreground">Completed</p></div>
                            <div><p className="font-bold text-2xl text-blue-500">{inProgressCount}</p><p className="text-sm text-muted-foreground">In Progress</p></div>
                            <div><p className="font-bold text-2xl text-primary">{coveragePhase}</p><p className="text-sm text-muted-foreground">Coverage Phase</p></div>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                     <Tabs value={filter} onValueChange={setFilter}>
                        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-5 mb-4">
                            <TabsTrigger value="All">All</TabsTrigger>
                            <TabsTrigger value="Not Started">Not Started</TabsTrigger>
                            <TabsTrigger value="In Progress">In Progress</TabsTrigger>
                            <TabsTrigger value="Completed">Completed</TabsTrigger>
                             <TabsTrigger value="High Priority" className="text-destructive">High Priority</TabsTrigger>
                        </TabsList>
                    </Tabs>
                    <div className="space-y-2 min-h-[300px]">
                        {chaptersLoading ? (
                            <div className="space-y-2">
                                {[...Array(5)].map((_, i) => <ChapterSkeleton key={i} />)}
                            </div>
                        ) :
                        filteredChapters && filteredChapters.length > 0 ? filteredChapters.map(chapter => (
                            <ChapterItem key={chapter.id} chapter={chapter} onUpdate={handleUpdateChapter} onDelete={handleDeleteChapter} />
                        )) : (
                            <div className="text-center text-muted-foreground p-8 h-full flex flex-col justify-center items-center bg-secondary/50 rounded-lg min-h-[300px]">
                                <BookMarked className="h-12 w-12 mb-4"/>
                                <p className="font-semibold text-lg">No Chapters Found</p>
                                <p className="max-w-xs mx-auto">There are no chapters in this category. Try a different filter or add new chapters.</p>
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>
            ) : (
             !subjectsLoading && (
                 <div className="text-center text-muted-foreground p-8 flex flex-col items-center border-2 border-dashed rounded-lg h-96 justify-center bg-card">
                    <BrainCircuit className="h-16 w-16 text-muted-foreground/50 mb-4" />
                    <p className="mb-2 font-semibold text-xl">Add a subject to get started</p>
                    <p className="mb-4 text-sm max-w-xs">Choose from predefined subjects like Mathematics, Science, and more to automatically populate your study plan.</p>
                    {student && <AddSubjectForm studentId={student.id} existingSubjects={subjects || []} />}
                </div>
            )
            )}
        </div>
    );
}
