'use client';
import { useState } from 'react';
import Image from 'next/image';
import { useStudent } from '@/hooks/use-student';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/Logo';
import { useFirestore } from '@/firebase';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import Spinner from '@/components/Spinner';
import { PlaceHolderImages } from '@/lib/placeholder-images';

export default function LoginPage() {
  const { login } = useStudent();
  const firestore = useFirestore();
  const [name, setName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  
  const loginHeroImage = PlaceHolderImages.find(img => img.id === 'login-hero');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !studentId.trim()) {
      setError('Please enter your name and student ID.');
      return;
    }
    if (!firestore) {
        setError('Firebase is not initialized. Please try again later.');
        return;
    }
    setError('');
    setIsLoading(true);

    try {
        const studentRef = doc(firestore, 'students', studentId.trim());
        const studentSnap = await getDoc(studentRef);

        const studentData = { id: studentId.trim(), name: name.trim() };

        if (!studentSnap.exists()) {
            await setDoc(studentRef, studentData);
        }
        
        login(studentData);

    } catch (err) {
        console.error("Login failed:", err);
        setError('An error occurred during login. Please try again.');
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <div className="w-full lg:grid lg:min-h-screen lg:grid-cols-2">
      <div className="flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <Card className="mx-auto w-full max-w-sm border-0 shadow-none lg:border lg:shadow-sm">
          <CardHeader className="space-y-4 text-center">
            <Logo className="mx-auto h-12 w-12 text-primary" />
            <CardTitle className="text-2xl font-bold">Welcome to StudyMate AI</CardTitle>
            <CardDescription>
              Enter your name and a unique ID to begin your personalized study journey.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  placeholder="e.g. Jane Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  autoComplete="name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="studentId">Student ID / Code</Label>
                <Input
                  id="studentId"
                  placeholder="e.g. A-12345"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  required
                />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading && <Spinner className="mr-2 h-4 w-4" />}
                Continue
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
      <div className="hidden bg-muted lg:block relative">
        {loginHeroImage && (
            <Image
                src={loginHeroImage.imageUrl}
                alt={loginHeroImage.description}
                data-ai-hint={loginHeroImage.imageHint}
                fill
                className="object-cover dark:brightness-[0.7]"
            />
        )}
      </div>
    </div>
  );
}
