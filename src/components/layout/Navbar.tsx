'use client';

import { signOut, useSession } from 'next-auth/react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { useState } from 'react';

export function Navbar() {
  const { data: session } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="bg-white border-b sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/dashboard" className="text-xl font-bold text-amber-600">
          Caffe Tracker
        </Link>

        {/* Desktop menu */}
        <div className="hidden md:flex items-center gap-4">
          <span className="text-gray-600">Ciao, {session?.user?.name}</span>
          <Button variant="ghost" onClick={() => signOut({ callbackUrl: '/' })}>
            Esci
          </Button>
        </div>

        {/* Mobile menu button */}
        <button
          className="md:hidden p-2 hover:bg-gray-100 rounded-lg"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            {menuOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden border-t bg-white p-4">
          <p className="text-gray-600 mb-4">Ciao, {session?.user?.name}</p>
          <Button variant="ghost" onClick={() => signOut({ callbackUrl: '/' })} className="w-full">
            Esci
          </Button>
        </div>
      )}
    </header>
  );
}
