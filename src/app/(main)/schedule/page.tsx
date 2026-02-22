'use client';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Sparkles } from 'lucide-react';
import Link from 'next/link';

export default function SchedulePage() {
  return (
    <div className="flex flex-col gap-6 items-center justify-center h-full text-center">
        <Card className="max-w-lg">
            <CardHeader>
                <CardTitle>AI Study Planner</CardTitle>
                <CardDescription>This feature is getting an upgrade!</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="flex flex-col items-center justify-center text-center text-muted-foreground py-10">
                    <Sparkles className="h-12 w-12 mb-4"/>
                    <p className="mb-2 font-medium">The AI Scheduler is being rebuilt.</p>
                    <p className="text-sm max-w-xs mx-auto mb-4">A new, more powerful AI-powered study planner is coming soon to help you prepare more effectively.</p>
                    <Button asChild>
                       <Link href="/subjects">Manage Your Subjects</Link>
                    </Button>
                </div>
            </CardContent>
       </Card>
    </div>
  );
}
