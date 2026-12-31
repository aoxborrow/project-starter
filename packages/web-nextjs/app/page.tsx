import { BackendStatus } from '@/components/BackendStatus';
import { Logo } from '@/components/Logo';

export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <h1>
        <Logo className="text-5xl" />
      </h1>
      <p className="text-lg text-muted-foreground">Hello, world.</p>
      <BackendStatus />
    </main>
  );
}
