'use client';

import { useState } from 'react';
import { useStudent } from '@/hooks/use-student';
import { useFirestore } from '@/firebase';
import { doc, writeBatch, collection, query, getDocs, updateDoc, getDoc, setDoc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import Spinner from '@/components/Spinner';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { User, Trash2 } from 'lucide-react';
import type { Student } from '@/lib/types';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

export default function SettingsPage() {
  const { student, updateStudent, logout, login } = useStudent();
  const firestore = useFirestore();
  const { toast } = useToast();
  
  const [nameInput, setNameInput] = useState(student?.name || '');
  const [idInput, setIdInput] = useState(student?.id || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isIdChangeConfirmOpen, setIsIdChangeConfirmOpen] = useState(false);

  const nameChanged = nameInput.trim() && nameInput.trim() !== student?.name;
  const idChanged = idInput.trim() && idInput.trim() !== student?.id;
  const canSave = (nameChanged || idChanged) && nameInput.trim() !== '' && idInput.trim() !== '';

  const handleIdChange = async () => {
    if (!firestore || !idChanged || !idInput.trim()) return;
    setIsSaving(true);
    const newId = idInput.trim();
    const studentRef = doc(firestore, 'students', newId);

    try {
        const studentSnap = await getDoc(studentRef);
        let studentDataToLogin: Student;

        if (studentSnap.exists()) {
            studentDataToLogin = { id: newId, ...studentSnap.data() } as Student;
            login(studentDataToLogin);
            toast({ title: 'Student ID Changed', description: `Successfully switched to student ID: ${newId}` });
            setIsSaving(false);
            setIsIdChangeConfirmOpen(false);
        } else {
            studentDataToLogin = { id: newId, name: nameInput.trim() || 'New Student' };
            setDoc(studentRef, { name: studentDataToLogin.name })
                .then(() => {
                     login(studentDataToLogin);
                     toast({ title: 'Student ID Changed', description: `Successfully created and switched to student ID: ${newId}` });
                })
                .catch((err) => {
                    const permissionError = new FirestorePermissionError({
                        path: studentRef.path,
                        operation: 'create',
                        requestResourceData: { name: studentDataToLogin.name }
                    });
                    errorEmitter.emit('permission-error', permissionError);
                    toast({ variant: "destructive", title: 'Error', description: 'An error occurred while creating new Student profile.' });
                })
                .finally(() => {
                    setIsSaving(false);
                    setIsIdChangeConfirmOpen(false);
                });
        }
    } catch (err) {
        const permissionError = new FirestorePermissionError({ path: studentRef.path, operation: 'get' });
        errorEmitter.emit('permission-error', permissionError);
        toast({ variant: "destructive", title: 'Error', description: 'An error occurred while checking for Student ID.' });
        setIsSaving(false);
        setIsIdChangeConfirmOpen(false);
    }
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!student || !firestore || !canSave) {
      return;
    }

    if (idChanged) {
        setIsIdChangeConfirmOpen(true);
        return;
    }
    
    setIsSaving(true);
    const studentRef = doc(firestore, 'students', student.id);
    const updatedStudentData = { name: nameInput.trim() };
    updateDoc(studentRef, updatedStudentData)
      .then(() => {
        updateStudent(updatedStudentData);
        toast({ title: 'Success', description: 'Your name has been updated.' });
      })
      .catch((error) => {
        const permissionError = new FirestorePermissionError({
            path: studentRef.path,
            operation: 'update',
            requestResourceData: updatedStudentData
        });
        errorEmitter.emit('permission-error', permissionError);
        toast({ variant: 'destructive', title: 'Error', description: 'Could not update your name.' });
      })
      .finally(() => {
        setIsSaving(false);
      });
  };

  const handleDeleteData = async () => {
    if (!student || !firestore) {
        toast({ variant: "destructive", title: "Error", description: "Could not delete data." });
        return;
    }
    setIsDeleting(true);
    try {
        const batch = writeBatch(firestore);

        const topicsSnapshot = await getDocs(query(collection(firestore, 'students', student.id, 'topics')));
        topicsSnapshot.forEach(topicDoc => batch.delete(topicDoc.ref));
        
        const subjectsSnapshot = await getDocs(query(collection(firestore, 'students', student.id, 'subjects')));
        subjectsSnapshot.forEach(subjectDoc => batch.delete(subjectDoc.ref));
        
        const scheduleRef = doc(firestore, 'students', student.id, 'schedules', 'active');
        batch.delete(scheduleRef);

        const studentRef = doc(firestore, 'students', student.id);
        batch.delete(studentRef);

        batch.commit()
            .then(() => {
                toast({ title: "Data Deleted", description: "All your study data has been permanently deleted." });
                logout();
            })
            .catch((error) => {
                const permissionError = new FirestorePermissionError({
                    path: `students/${student.id}`,
                    operation: 'delete',
                });
                errorEmitter.emit('permission-error', permissionError);
                toast({ variant: "destructive", title: "Error", description: "An error occurred while deleting your data." });
            })
            .finally(() => {
                setIsDeleting(false);
            });

    } catch (error) {
        const permissionError = new FirestorePermissionError({
            path: `students/${student.id}/topics`,
            operation: 'list',
        });
        errorEmitter.emit('permission-error', permissionError);
        toast({ variant: "destructive", title: "Error", description: "An error occurred while reading data to delete." });
        setIsDeleting(false);
    }
  };


  return (
    <>
      <div className="mx-auto grid w-full max-w-4xl gap-6">
        <div className="grid gap-4">
            <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
            <p className="text-muted-foreground">Manage your account settings and preferences.</p>
        </div>

        <div className="grid gap-12">
          {/* Profile Section */}
          <div className="grid gap-4">
              <div className="flex items-center gap-3">
                  <User className="h-6 w-6" />
                  <h2 className="text-xl font-semibold">Profile</h2>
              </div>
              <Card>
                  <form onSubmit={handleSave}>
                      <CardHeader>
                          <CardTitle>Personal Information</CardTitle>
                          <CardDescription>Update your personal details.</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                          <div className="space-y-2">
                              <Label htmlFor="name">Full Name</Label>
                              <Input id="name" value={nameInput} onChange={(e) => setNameInput(e.target.value)} placeholder="Your name" />
                          </div>
                          <div className="space-y-2">
                              <Label htmlFor="studentId">Student ID</Label>
                              <Input id="studentId" value={idInput} onChange={(e) => setIdInput(e.target.value)} />
                              <p className="text-xs text-muted-foreground">Changing your ID will log you into a new profile. Your current data will not be moved.</p>
                          </div>
                      </CardContent>
                      <CardFooter className="border-t px-6 py-4">
                          <Button type="submit" disabled={isSaving || !canSave}>
                              {isSaving && <Spinner className="mr-2 h-4 w-4" />}
                              Save Changes
                          </Button>
                      </CardFooter>
                  </form>
              </Card>
          </div>

          {/* Danger Zone Section */}
          <div className="grid gap-4">
              <div className="flex items-center gap-3">
                  <Trash2 className="h-6 w-6 text-destructive" />
                  <h2 className="text-xl font-semibold text-destructive">Danger Zone</h2>
              </div>
              <Card className="border-destructive">
                 <CardHeader>
                    <CardTitle>Delete Account</CardTitle>
                    <CardDescription>Permanently delete your account and all associated data. This action cannot be undone.</CardDescription>
                </CardHeader>
                <CardContent>
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="destructive" disabled={isDeleting}>
                                {isDeleting && <Spinner className="mr-2 h-4 w-4" />}
                                Delete All Data
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                <AlertDialogDescription>
                                This action will permanently delete your account, subjects, and all study progress. This data cannot be recovered.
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
                </CardContent>
              </Card>
          </div>
        </div>
      </div>

      <AlertDialog open={isIdChangeConfirmOpen} onOpenChange={setIsIdChangeConfirmOpen}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>Change Student ID?</AlertDialogTitle>
                <AlertDialogDescription>
                    Changing your Student ID will log you into a different profile. 
                    Your current study data (subjects, topics) will NOT be moved. 
                    If the new ID doesn't exist, a new profile will be created. Are you sure you want to continue?
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel onClick={() => setIsIdChangeConfirmOpen(false)}>Cancel</AlertDialogCancel>
                <AlertDialogAction
                    onClick={handleIdChange}
                    disabled={isSaving}
                >
                {isSaving ? <Spinner className="mr-2 h-4 w-4" /> : null}
                Yes, Change ID
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
  </>
  );
}
