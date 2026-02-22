'use client';

import { useState } from 'react';
import { useStudent } from '@/hooks/use-student';
import { useFirestore } from '@/firebase';
import { doc, writeBatch, collection, query, getDocs, updateDoc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import Spinner from '@/components/Spinner';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

export default function SettingsPage() {
  const { student, updateStudent, logout } = useStudent();
  const firestore = useFirestore();
  const { toast } = useToast();
  
  const [name, setName] = useState(student?.name || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!student || !firestore || !name.trim()) {
      toast({ variant: 'destructive', title: 'Error', description: 'Name cannot be empty.' });
      return;
    }
    setIsSaving(true);
    try {
      const studentRef = doc(firestore, 'students', student.id);
      await updateDoc(studentRef, { name: name.trim() });
      
      const updatedStudentData = { name: name.trim() };
      updateStudent(updatedStudentData);
      
      toast({ title: 'Success', description: 'Your name has been updated.' });
    } catch (error) {
      console.error('Error updating name:', error);
      toast({ variant: 'destructive', title: 'Error', description: 'Could not update your name.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteData = async () => {
    if (!student || !firestore) {
        toast({ variant: "destructive", title: "Error", description: "Could not delete data." });
        return;
    }
    setIsDeleting(true);
    try {
        const batch = writeBatch(firestore);

        // Delete all topics
        const topicsSnapshot = await getDocs(query(collection(firestore, 'students', student.id, 'topics')));
        topicsSnapshot.forEach(topicDoc => batch.delete(topicDoc.ref));
        
        // Delete all subjects
        const subjectsSnapshot = await getDocs(query(collection(firestore, 'students', student.id, 'subjects')));
        subjectsSnapshot.forEach(subjectDoc => batch.delete(subjectDoc.ref));

        // Delete student document
        const studentRef = doc(firestore, 'students', student.id);
        batch.delete(studentRef);

        await batch.commit();
        
        toast({ title: "Data Deleted", description: "All your study data has been permanently deleted." });
        
        logout();

    } catch (error) {
        console.error("Error deleting data:", error);
        toast({ variant: "destructive", title: "Error", description: "An error occurred while deleting your data." });
    } finally {
        setIsDeleting(false);
    }
  };


  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <Card>
        <CardHeader>
          <CardTitle>Profile Settings</CardTitle>
          <CardDescription>Manage your personal information. This is how your name appears in the app.</CardDescription>
        </CardHeader>
        <form onSubmit={handleSave}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Full Name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="studentId">Student ID</Label>
              <Input id="studentId" value={student?.id || ''} disabled />
            </div>
          </CardContent>
          <CardFooter className="border-t px-6 py-4">
            <Button type="submit" disabled={isSaving || name === student?.name}>
              {isSaving && <Spinner className="mr-2 h-4 w-4" />}
              Save Changes
            </Button>
          </CardFooter>
        </form>
      </Card>

      <Card className="border-destructive">
        <CardHeader>
          <CardTitle>Danger Zone</CardTitle>
          <CardDescription>This action is permanent and cannot be undone.</CardDescription>
        </CardHeader>
        <CardContent>
            <div className="flex justify-between items-center">
                <div>
                    <p className="font-medium">Delete All Data</p>
                    <p className="text-sm text-muted-foreground">Erase all your subjects, chapters, and profile information.</p>
                </div>
                <AlertDialog>
                    <AlertDialogTrigger asChild>
                    <Button variant="destructive" disabled={isDeleting}>
                        {isDeleting && <Spinner className="mr-2 h-4 w-4" />}
                        Delete Account
                    </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                        This action will permanently delete all your data. This cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                        onClick={handleDeleteData}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        disabled={isDeleting}
                        >
                        Yes, delete everything
                        </AlertDialogAction>
                    </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </CardContent>
      </Card>
    </div>
  );
}
