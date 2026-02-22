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
import { PlusCircle, Trash2, Calendar as CalendarIcon, ClipboardList } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format, isPast, isFuture, isToday } from 'date-fns';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';


type Priority = 'Low' | 'Medium' | 'High';

const AddTodoForm = ({ studentId }: { studentId: string }) => {
    const [task, setTask] = useState('');
    const [deadline, setDeadline] = useState<Date | undefined>();
    const [priority, setPriority] = useState<Priority>('Medium');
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
                priority,
            });
            setTask('');
            setDeadline(undefined);
            setPriority('Medium');
            setOpen(false);
            toast({ title: 'Success', description: 'Task added.' });
        } catch (error) {
            toast({ variant: "destructive", title: "Error", description: "Could not add task." });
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
                    <div className="grid grid-cols-2 gap-4">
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
                        <div>
                            <Label htmlFor="priority">Priority</Label>
                            <Select onValueChange={setPriority} defaultValue={priority}>
                                <SelectTrigger id="priority">
                                    <SelectValue placeholder="Select priority" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Low">Low</SelectItem>
                                    <SelectItem value="Medium">Medium</SelectItem>
                                    <SelectItem value="High">High</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button type="submit">Add Task</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

const priorityVariant: { [key in Priority]: 'default' | 'secondary' | 'destructive' } = {
    Low: 'secondary',
    Medium: 'default',
    High: 'destructive'
}

const TodoItem = ({ todo, onToggle, onDelete }: { todo: Todo, onToggle: (id: string, completed: boolean) => void, onDelete: (id: string) => void }) => {
    return (
        <div className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors group">
            <div className="flex items-center">
                <Checkbox
                    id={`todo-${todo.id}`}
                    checked={todo.completed}
                    onCheckedChange={() => onToggle(todo.id, todo.completed)}
                    className="mr-4 h-5 w-5"
                />
                <div>
                    <label
                        htmlFor={`todo-${todo.id}`}
                        className={cn('font-medium', todo.completed && 'line-through text-muted-foreground')}
                    >
                        {todo.task}
                    </label>
                    <p className={cn('text-sm text-muted-foreground', isPast(todo.deadline.toDate()) && !todo.completed && 'text-destructive font-medium')}>
                        Due: {format(todo.deadline.toDate(), 'PPP')}
                    </p>
                </div>
            </div>
            <div className="flex items-center gap-2">
                 <Badge variant={priorityVariant[todo.priority]} className={cn(todo.completed && 'opacity-50', 'w-20 justify-center')}>
                    {todo.priority}
                </Badge>
                <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100" onClick={() => onDelete(todo.id)}>
                    <Trash2 className="h-4 w-4 text-muted-foreground" />
                </Button>
            </div>
        </div>
    )
}

export default function TodoPage() {
    const { student } = useStudent();
    const firestore = useFirestore();
    const { toast } = useToast();
    const [filter, setFilter] = useState('upcoming');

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

    const filteredTodos = useMemo(() => {
        if (!todos) return [];
        const now = new Date();
        switch(filter) {
            case 'overdue':
                return todos.filter(t => !t.completed && isPast(t.deadline.toDate()));
            case 'completed':
                return todos.filter(t => t.completed);
            case 'upcoming':
            default:
                return todos.filter(t => !t.completed && (isToday(t.deadline.toDate()) || isFuture(t.deadline.toDate())));
        }
    }, [todos, filter]);


    return (
        <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold">Tasks</h1>
                {student && <AddTodoForm studentId={student.id} />}
            </div>

            <Card className="transition-shadow hover:shadow-md">
                <CardHeader>
                    <CardTitle>Your Tasks</CardTitle>
                    <CardDescription>Stay on top of your responsibilities.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Tabs value={filter} onValueChange={setFilter}>
                        <TabsList className="grid w-full grid-cols-3 mb-4">
                            <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
                            <TabsTrigger value="overdue">Overdue</TabsTrigger>
                            <TabsTrigger value="completed">Completed</TabsTrigger>
                        </TabsList>
                        
                        <div className="space-y-2 min-h-[300px]">
                            {filteredTodos && filteredTodos.length > 0 ? filteredTodos.map(todo => (
                                <TodoItem key={todo.id} todo={todo} onToggle={handleToggleTodo} onDelete={handleDeleteTodo} />
                            )) : (
                                <div className="text-center text-muted-foreground p-8 h-full flex flex-col justify-center items-center">
                                    <ClipboardList className="h-12 w-12 mb-4"/>
                                    <p className="font-semibold">All clear!</p>
                                    <p>No tasks in this category.</p>
                                </div>
                            )}
                        </div>
                    </Tabs>
                </CardContent>
            </Card>
        </div>
    );
}
