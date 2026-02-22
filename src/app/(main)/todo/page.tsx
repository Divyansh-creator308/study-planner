'use client';

import { useState, type FormEvent, useMemo } from 'react';
import { useFirestore, useCollection } from '@/firebase';
import { useStudent } from '@/hooks/use-student';
import { collection, query, addDoc, doc, updateDoc, deleteDoc, Timestamp, orderBy } from 'firebase/firestore';
import type { Todo } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { PlusCircle, Trash2, Calendar as CalendarIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format, isPast } from 'date-fns';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from '@/components/ui/label';

const AddTodoForm = ({ studentId }: { studentId: string }) => {
    const [task, setTask] = useState('');
    const [deadline, setDeadline] = useState<Date | undefined>();
    const [open, setOpen] = useState(false);
    const { toast } = useToast();
    const firestore = useFirestore();

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!task.trim() || !deadline || !firestore) {
            toast({ variant: 'destructive', title: 'Missing Information', description: 'Please provide a task and a deadline.' });
            return;
        }

        try {
            await addDoc(collection(firestore, 'students', studentId, 'todos'), {
                task,
                deadline: Timestamp.fromDate(deadline),
                completed: false,
                createdAt: Timestamp.now(),
            });
            setTask('');
            setDeadline(undefined);
            setOpen(false);
            toast({ title: 'Success', description: 'To-do item added.' });
        } catch (error) {
            toast({ variant: "destructive", title: "Error", description: "Could not add to-do item." });
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button>
                    <PlusCircle className="mr-2 h-4 w-4" /> Add Task
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Add a new task</DialogTitle>
                    <DialogDescription>What do you need to get done?</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <Label htmlFor="task">Task</Label>
                        <Input id="task" value={task} onChange={e => setTask(e.target.value)} placeholder="e.g. Finish math homework" />
                    </div>
                    <div>
                        <Label htmlFor="deadline">Deadline</Label>
                         <Popover>
                            <PopoverTrigger asChild>
                                <Button
                                    variant={"outline"}
                                    className={cn(
                                        "w-full justify-start text-left font-normal",
                                        !deadline && "text-muted-foreground"
                                    )}
                                >
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {deadline ? format(deadline, "PPP") : <span>Pick a date</span>}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                                <Calendar mode="single" selected={deadline} onSelect={setDeadline} initialFocus />
                            </PopoverContent>
                        </Popover>
                    </div>
                    <DialogFooter>
                        <Button type="submit">Add Task</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default function TodoPage() {
    const { student } = useStudent();
    const firestore = useFirestore();
    const { toast } = useToast();

    const todosQuery = useMemo(() => {
        if (!student || !firestore) return null;
        return query(collection(firestore, 'students', student.id, 'todos'), orderBy('deadline', 'asc'));
    }, [student, firestore]);
    
    const { data: todos } = useCollection<Todo>(todosQuery);

    const handleToggleTodo = async (todoId: string, completed: boolean) => {
        if (!firestore || !student) return;
        const todoRef = doc(firestore, 'students', student.id, 'todos', todoId);
        await updateDoc(todoRef, { completed: !completed });
    };

    const handleDeleteTodo = async (todoId: string) => {
        if (!firestore || !student) return;
        await deleteDoc(doc(firestore, 'students', student.id, 'todos', todoId));
        toast({ title: 'Task deleted' });
    };

    return (
        <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold">To-Do List</h1>
                {student && <AddTodoForm studentId={student.id} />}
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Your Tasks</CardTitle>
                    <CardDescription>Stay on top of your responsibilities.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {todos && todos.length > 0 ? todos.map(todo => (
                            <div key={todo.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors">
                                <div className="flex items-center">
                                    <Checkbox
                                        id={`todo-${todo.id}`}
                                        checked={todo.completed}
                                        onCheckedChange={() => handleToggleTodo(todo.id, todo.completed)}
                                        className="mr-4 h-5 w-5"
                                    />
                                    <div>
                                        <label
                                            htmlFor={`todo-${todo.id}`}
                                            className={cn('font-medium', todo.completed && 'line-through text-muted-foreground')}
                                        >
                                            {todo.task}
                                        </label>
                                        <p className={cn('text-sm text-muted-foreground', todo.deadline && isPast(todo.deadline.toDate()) && !todo.completed && 'text-destructive font-medium')}>
                                            Due: {todo.deadline && format(todo.deadline.toDate(), 'PPP')}
                                        </p>
                                    </div>
                                </div>
                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleDeleteTodo(todo.id)}>
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>
                        )) : (
                            <div className="text-center text-muted-foreground p-8">
                                You have no tasks. Add one to get started!
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
