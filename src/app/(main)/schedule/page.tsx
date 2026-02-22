'use client';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { BrainCircuit } from 'lucide-react';
import Link from 'next/link';

export default function SchedulePage() {
  return (
    <div className="flex flex-col gap-6 items-center justify-center h-full text-center">
        <Card className="max-w-lg">
            <CardHeader>
                <CardTitle>Feature Not Available</CardTitle>
                <CardDescription>The AI Schedule Planner has been removed.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="flex flex-col items-center justify-center text-center text-muted-foreground py-10">
                    <BrainCircuit className="h-12 w-12 mb-4"/>
                    <p className="mb-2 font-medium">This feature is no longer available.</p>
                    <p className="text-sm max-w-xs mx-auto mb-4">All study management can now be done directly within your subjects.</p>
                    <Button asChild>
                       <Link href="/dashboard">Go to Dashboard</Link>
                    </Button>
                </div>
            </CardContent>
       </Card>
    </div>
  );
}
