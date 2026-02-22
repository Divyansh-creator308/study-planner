'use client';

import { useRouter } from 'next/navigation';
import {
  Book,
  Home,
  ListTodo,
  Menu,
  GraduationCap
} from 'lucide-react';
import { useStudent } from '@/hooks/use-student';
import { Logo } from '@/components/Logo';
import { StudentNav } from '@/components/StudentNav';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import Spinner from '@/components/Spinner';


const navItems = [
  { href: '/dashboard', icon: Home, label: 'Dashboard' },
  { href: '/subjects', icon: Book, label: 'Subjects' },
  { href: '/todo', icon: ListTodo, label: 'To-Do List' },
  { href: '/schedule', icon: GraduationCap, label: 'AI Schedule' },
];

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const { student, isLoading: loading } = useStudent();
  const router = useRouter();
  const pathname = usePathname();

  if (loading) {
    return <div className="flex h-screen items-center justify-center"><Spinner className="h-12 w-12" /></div>;
  }

  if (!student) {
    router.replace('/login');
    return null;
  }

  const NavLinks = ({ className }: { className?: string }) => (
    <nav className={cn('flex flex-col gap-2', className)}>
      {navItems.map((item) => (
        <Link
          key={item.label}
          href={item.href}
          className={cn(
            'flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary',
            pathname === item.href && 'bg-muted text-primary'
          )}
        >
          <item.icon className="h-4 w-4" />
          {item.label}
        </Link>
      ))}
    </nav>
  );


  return (
    <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]">
      <div className="hidden border-r bg-card md:block">
        <div className="flex h-full max-h-screen flex-col gap-2">
          <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
            <Link href="/" className="flex items-center gap-2 font-semibold">
              <Logo className="h-6 w-6 text-primary" />
              <span className="">StudyMate AI</span>
            </Link>
          </div>
          <div className="flex-1">
            <NavLinks className="grid items-start px-2 text-sm font-medium lg:px-4" />
          </div>
        </div>
      </div>
      <div className="flex flex-col">
        <header className="flex h-14 items-center gap-4 border-b bg-card px-4 lg:h-[60px] lg:px-6">
          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="shrink-0 md:hidden"
              >
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle navigation menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="flex flex-col">
               <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
                <Link href="/" className="flex items-center gap-2 font-semibold">
                  <Logo className="h-6 w-6 text-primary" />
                  <span className="">StudyMate AI</span>
                </Link>
              </div>
              <NavLinks className="grid gap-2 text-lg font-medium" />
            </SheetContent>
          </Sheet>
          <div className="w-full flex-1">
            {/* Can add a search bar here later */}
          </div>
          <StudentNav />
        </header>
        <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6 bg-background">
          {children}
        </main>
      </div>
    </div>
  );
}
