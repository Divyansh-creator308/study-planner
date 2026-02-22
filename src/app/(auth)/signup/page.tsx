'use client';

import Link from 'next/link';
import { AuthForm } from '@/components/auth/AuthForm';
import { Logo } from '@/components/Logo';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Image from 'next/image';
import { PlaceHolderImages } from '@/lib/placeholder-images';

export default function SignupPage() {
    const loginImage = PlaceHolderImages.find(p => p.id === 'login-hero');
  return (
    <div className="w-full min-h-screen lg:grid lg:grid-cols-2">
      <div className="hidden bg-muted lg:block relative">
          {loginImage && (
            <Image
                src={loginImage.imageUrl}
                alt={loginImage.description}
                data-ai-hint={loginImage.imageHint}
                fill
                className="object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-background to-transparent" />
      </div>
      <div className="flex items-center justify-center py-12">
        <Card className="mx-auto w-full max-w-sm">
          <CardHeader className="space-y-4 text-center">
            <Logo className="mx-auto h-12 w-12 text-primary" />
            <CardTitle className="text-2xl font-bold">Create an Account</CardTitle>
            <CardDescription>
              Start your journey with StudyMate AI today.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AuthForm mode="signup" />
            <div className="mt-4 text-center text-sm">
              Already have an account?{' '}
              <Link href="/login" className="underline text-primary font-medium">
                Sign in
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
