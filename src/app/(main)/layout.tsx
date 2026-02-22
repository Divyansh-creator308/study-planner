'use client';

import { useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  BookText,
  Menu,
  Settings,
  CalendarDays,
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
import { ThemeToggle } from '@/components/ThemeToggle';


const navItems = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/subjects', icon: BookText, label: 'Subjects' },
  { href: '/schedule', icon: CalendarDays, label: 'AI Schedule' },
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
            'flex items-center gap-3 rounded-lg px-3 py-2 text-primary-foreground/80 transition-all hover:bg-primary-foreground/10 hover:text-primary-foreground',
            pathname === item.href && 'bg-primary-foreground/10 text-primary-foreground'
          )}
        >
          <item.icon className="h-5 w-5" />
          {item.label}
        </Link>
      ))}
    </nav>
  );

  const BottomNav = () => (
     <div className="mt-auto flex flex-col gap-4 p-4">
        <div className="p-2 rounded-lg bg-black/20">
            <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-foreground/10 text-primary-foreground">
                    <Settings className="h-5 w-5" />
                </div>
                <div>
                    <p className="text-sm font-medium text-primary-foreground">Roll No: {student?.id}</p>
                     <p className="text-xs text-primary-foreground/80">Settings</p>
                </div>
                <ThemeToggle />
            </div>
        </div>
    </div>
  );


  return (
    <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]">
      <div className="hidden border-r bg-primary text-primary-foreground md:block">
        <div className="flex h-full max-h-screen flex-col gap-2">
          <div className="flex h-14 items-center border-b border-primary-foreground/20 px-4 lg:h-[60px] lg:px-6">
            <Link href="/" className="flex items-center gap-2 font-semibold text-primary-foreground">
              <Logo className="h-6 w-6" />
              <span className="">StudyMate AI</span>
            </Link>
          </div>
          <div className="flex-1 overflow-auto">
            <NavLinks className="grid items-start px-2 text-sm font-medium lg:px-4" />
          </div>
          <BottomNav />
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
            <SheetContent side="left" className="flex flex-col bg-primary text-primary-foreground p-0">
               <div className="flex h-14 items-center border-b border-primary-foreground/20 px-4 lg:h-[60px] lg:px-6">
                <Link href="/" className="flex items-center gap-2 font-semibold text-primary-foreground">
                  <Logo className="h-6 w-6" />
                  <span className="">StudyMate AI</span>
                </Link>
              </div>
              <div className="flex-1 overflow-auto">
                <NavLinks className="grid gap-2 p-4 text-base font-medium" />
              </div>
              <BottomNav />
            </SheetContent>
          </Sheet>
          <div className="w-full flex-1">
            <h1 className="text-xl font-semibold capitalize hidden md:block">
              {pathname.substring(1) || 'Dashboard'}
            </h1>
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
