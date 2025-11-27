'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';

interface Group {
  id: string;
  name: string;
  description: string | null;
  inviteCode: string;
  role: string;
}

export default function DashboardPage() {
  const { status } = useSession();
  const router = useRouter();
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDescription, setNewGroupDescription] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
    }
  }, [status, router]);

  useEffect(() => {
    if (status === 'authenticated') {
      fetchGroups();
    }
  }, [status]);

  const fetchGroups = async () => {
    try {
      const res = await fetch('/api/groups');
      if (res.ok) {
        const data = await res.json();
        setGroups(data);
      }
    } catch (error) {
      console.error('Error fetching groups:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setCreating(true);

    try {
      const res = await fetch('/api/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newGroupName,
          description: newGroupDescription,
        }),
      });

      if (res.ok) {
        setShowCreateModal(false);
        setNewGroupName('');
        setNewGroupDescription('');
        fetchGroups();
      } else {
        const data = await res.json();
        setError(data.error || 'Errore nella creazione del gruppo');
      }
    } catch {
      setError('Errore nella creazione del gruppo');
    } finally {
      setCreating(false);
    }
  };

  const handleJoinGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setJoining(true);

    try {
      const res = await fetch('/api/groups/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inviteCode }),
      });

      if (res.ok) {
        setShowJoinModal(false);
        setInviteCode('');
        fetchGroups();
      } else {
        const data = await res.json();
        setError(data.error || 'Errore nell\'unirsi al gruppo');
      }
    } catch {
      setError('Errore nell\'unirsi al gruppo');
    } finally {
      setJoining(false);
    }
  };

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <h1 className="text-2xl font-bold">I tuoi Gruppi Caffe</h1>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setShowJoinModal(true)}>
              Unisciti a un gruppo
            </Button>
            <Button onClick={() => setShowCreateModal(true)}>
              Crea gruppo
            </Button>
          </div>
        </div>

        {groups.length === 0 ? (
          <Card className="text-center py-12">
            <div className="text-5xl mb-4">&#9749;</div>
            <h2 className="text-xl font-semibold mb-2">Nessun gruppo ancora</h2>
            <p className="text-gray-600 mb-6">
              Crea un nuovo gruppo o unisciti a uno esistente con un codice invito
            </p>
            <div className="flex gap-2 justify-center">
              <Button variant="secondary" onClick={() => setShowJoinModal(true)}>
                Unisciti a un gruppo
              </Button>
              <Button onClick={() => setShowCreateModal(true)}>
                Crea gruppo
              </Button>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {groups.map((group) => (
              <Link key={group.id} href={`/groups/${group.id}`}>
                <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <span className="text-2xl">&#9749;</span>
                      {group.name}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {group.description && (
                      <p className="text-gray-600 text-sm mb-3">{group.description}</p>
                    )}
                    <span className={`inline-block px-2 py-1 text-xs rounded-full ${
                      group.role === 'admin'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-gray-100 text-gray-700'
                    }`}>
                      {group.role === 'admin' ? 'Admin' : 'Membro'}
                    </span>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </main>

      {/* Create Group Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Crea nuovo gruppo"
      >
        <form onSubmit={handleCreateGroup} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
              {error}
            </div>
          )}
          <Input
            label="Nome del gruppo"
            value={newGroupName}
            onChange={(e) => setNewGroupName(e.target.value)}
            required
            placeholder="Es: Ufficio Marketing"
          />
          <Input
            label="Descrizione (opzionale)"
            value={newGroupDescription}
            onChange={(e) => setNewGroupDescription(e.target.value)}
            placeholder="Una breve descrizione"
          />
          <div className="flex gap-2 justify-end">
            <Button type="button" variant="secondary" onClick={() => setShowCreateModal(false)}>
              Annulla
            </Button>
            <Button type="submit" loading={creating}>
              Crea
            </Button>
          </div>
        </form>
      </Modal>

      {/* Join Group Modal */}
      <Modal
        isOpen={showJoinModal}
        onClose={() => setShowJoinModal(false)}
        title="Unisciti a un gruppo"
      >
        <form onSubmit={handleJoinGroup} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
              {error}
            </div>
          )}
          <Input
            label="Codice invito"
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value)}
            required
            placeholder="Es: ABC12345"
          />
          <div className="flex gap-2 justify-end">
            <Button type="button" variant="secondary" onClick={() => setShowJoinModal(false)}>
              Annulla
            </Button>
            <Button type="submit" loading={joining}>
              Unisciti
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
