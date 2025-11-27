'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';

export default function Home() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === 'authenticated') {
      router.push('/dashboard');
    }
  }, [status, router]);

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-600" />
      </div>
    );
  }

  return (
    <main className="min-h-screen flex flex-col">
      <header className="p-4 border-b bg-white">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <h1 className="text-xl font-bold text-amber-600">Caffe Tracker</h1>
          <div className="flex gap-2">
            <Link href="/login">
              <Button variant="ghost">Accedi</Button>
            </Link>
            <Link href="/register">
              <Button>Registrati</Button>
            </Link>
          </div>
        </div>
      </header>

      <div className="flex-1 flex items-center justify-center p-4">
        <div className="max-w-2xl text-center">
          <div className="text-6xl mb-6">&#9749;</div>
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Tieni traccia dei caffe offerti
          </h2>
          <p className="text-xl text-gray-600 mb-8">
            Crea gruppi con i tuoi colleghi, registra i caffe offerti e scopri chi e il piu generoso!
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/register">
              <Button size="lg">Inizia ora</Button>
            </Link>
            <Link href="/login">
              <Button variant="secondary" size="lg">Ho gia un account</Button>
            </Link>
          </div>

          <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-8">
            <div className="p-4">
              <div className="text-3xl mb-2">&#128101;</div>
              <h3 className="font-semibold mb-2">Crea Gruppi</h3>
              <p className="text-gray-600 text-sm">Organizza i tuoi colleghi in gruppi caffe</p>
            </div>
            <div className="p-4">
              <div className="text-3xl mb-2">&#128203;</div>
              <h3 className="font-semibold mb-2">Registra</h3>
              <p className="text-gray-600 text-sm">Tieni traccia di ogni caffe offerto</p>
            </div>
            <div className="p-4">
              <div className="text-3xl mb-2">&#127942;</div>
              <h3 className="font-semibold mb-2">Statistiche</h3>
              <p className="text-gray-600 text-sm">Scopri chi offre di piu</p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
