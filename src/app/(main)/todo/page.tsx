'use client';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ClipboardList } from 'lucide-react';
import Link from 'next/link';

export default function TodoPage() {
  return (
    <div className="flex flex-col gap-6 items-center justify-center h-full text-center">
        <Card className="max-w-lg">
            <CardHeader>
                <CardTitle>Task Management</CardTitle>
                <CardDescription>This feature has been integrated into your subjects.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="flex flex-col items-center justify-center text-center text-muted-foreground py-10">
                    <ClipboardList className="h-12 w-12 mb-4"/>
                    <p className="mb-2 font-medium">Tasks are now part of your chapters.</p>
                    <p className="text-sm max-w-xs mx-auto mb-4">You can manage priorities and track completion directly within each subject for a more focused workflow.</p>
                    <Button asChild>
                       <Link href="/subjects">Go to Subjects</Link>
                    </Button>
                </div>
            </CardContent>
       </Card>
    </div>
  );
}
