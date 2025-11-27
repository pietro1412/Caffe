'use client';

import { useSession } from 'next-auth/react';
import { useRouter, useParams } from 'next/navigation';
import { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { formatDate } from '@/lib/utils';

interface Member {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface CoffeeOffer {
  id: string;
  quantity: number;
  date: string;
  notes: string | null;
  offerer: { id: string; name: string };
  receiver: { id: string; name: string };
}

interface Stats {
  totalCoffees: number;
  recentCoffees: number;
  topOfferers: Array<{
    userId: string;
    userName: string;
    coffeesOffered: number;
    balance: number;
  }>;
  memberStats: Array<{
    userId: string;
    userName: string;
    coffeesOffered: number;
    coffeesReceived: number;
    balance: number;
  }>;
}

interface Group {
  id: string;
  name: string;
  description: string | null;
  inviteCode: string;
  userRole: string;
  members: Member[];
}

export default function GroupPage() {
  const { status, data: session } = useSession();
  const router = useRouter();
  const params = useParams();
  const groupId = params.groupId as string;

  const [group, setGroup] = useState<Group | null>(null);
  const [coffees, setCoffees] = useState<CoffeeOffer[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'coffees' | 'stats' | 'members'>('coffees');

  // Modal states
  const [showAddCoffeeModal, setShowAddCoffeeModal] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [coffeeToDelete, setCoffeeToDelete] = useState<string | null>(null);

  // Form states
  const [receiverId, setReceiverId] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [coffeeDate, setCoffeeDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
    }
  }, [status, router]);

  useEffect(() => {
    if (status === 'authenticated' && groupId) {
      fetchData();
    }
  }, [status, groupId]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [groupRes, coffeesRes, statsRes] = await Promise.all([
        fetch(`/api/groups/${groupId}`),
        fetch(`/api/groups/${groupId}/coffees`),
        fetch(`/api/groups/${groupId}/stats`),
      ]);

      if (groupRes.ok) {
        setGroup(await groupRes.json());
      } else {
        router.push('/dashboard');
        return;
      }

      if (coffeesRes.ok) {
        setCoffees(await coffeesRes.json());
      }

      if (statsRes.ok) {
        setStats(await statsRes.json());
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddCoffee = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const res = await fetch(`/api/groups/${groupId}/coffees`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          receiverId,
          quantity: parseInt(quantity),
          date: coffeeDate,
          notes: notes || null,
        }),
      });

      if (res.ok) {
        setShowAddCoffeeModal(false);
        setReceiverId('');
        setQuantity('1');
        setNotes('');
        fetchData();
      } else {
        const data = await res.json();
        setError(data.error || 'Errore nell\'aggiunta del caffe');
      }
    } catch {
      setError('Errore nell\'aggiunta del caffe');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCoffee = async () => {
    if (!coffeeToDelete) return;

    try {
      const res = await fetch(`/api/groups/${groupId}/coffees/${coffeeToDelete}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        setShowDeleteModal(false);
        setCoffeeToDelete(null);
        fetchData();
      }
    } catch (error) {
      console.error('Error deleting coffee:', error);
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const res = await fetch(`/api/groups/${groupId}/invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: inviteEmail }),
      });

      const data = await res.json();

      if (res.ok) {
        setShowInviteModal(false);
        setInviteEmail('');
        fetchData();
        alert(data.message);
      } else {
        setError(data.error || 'Errore nell\'invito');
      }
    } catch {
      setError('Errore nell\'invito');
    } finally {
      setSubmitting(false);
    }
  };

  const copyInviteCode = () => {
    if (group?.inviteCode) {
      navigator.clipboard.writeText(group.inviteCode);
      alert('Codice copiato!');
    }
  };

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-600" />
      </div>
    );
  }

  if (!group) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <Link href="/dashboard" className="text-amber-600 hover:underline text-sm mb-2 inline-block">
            &larr; Torna alla dashboard
          </Link>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-2">
                <span>&#9749;</span> {group.name}
              </h1>
              {group.description && (
                <p className="text-gray-600 mt-1">{group.description}</p>
              )}
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setShowInviteModal(true)}>
                Invita
              </Button>
              <Button onClick={() => setShowAddCoffeeModal(true)}>
                + Registra Caffe
              </Button>
            </div>
          </div>
        </div>

        {/* Stats Summary */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <Card>
              <CardContent className="text-center py-4">
                <div className="text-3xl font-bold text-amber-600">{stats.totalCoffees}</div>
                <div className="text-sm text-gray-600">Caffe totali</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="text-center py-4">
                <div className="text-3xl font-bold text-amber-600">{stats.recentCoffees}</div>
                <div className="text-sm text-gray-600">Ultimi 7 giorni</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="text-center py-4">
                <div className="text-3xl font-bold text-amber-600">{group.members.length}</div>
                <div className="text-sm text-gray-600">Membri</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="text-center py-4">
                <div className="text-3xl font-bold text-amber-600">
                  {stats.topOfferers[0]?.userName?.split(' ')[0] || '-'}
                </div>
                <div className="text-sm text-gray-600">Top offritore</div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Tabs */}
        <div className="flex border-b mb-6">
          <button
            className={`px-4 py-2 font-medium ${
              activeTab === 'coffees'
                ? 'text-amber-600 border-b-2 border-amber-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
            onClick={() => setActiveTab('coffees')}
          >
            Caffe
          </button>
          <button
            className={`px-4 py-2 font-medium ${
              activeTab === 'stats'
                ? 'text-amber-600 border-b-2 border-amber-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
            onClick={() => setActiveTab('stats')}
          >
            Statistiche
          </button>
          <button
            className={`px-4 py-2 font-medium ${
              activeTab === 'members'
                ? 'text-amber-600 border-b-2 border-amber-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
            onClick={() => setActiveTab('members')}
          >
            Membri
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'coffees' && (
          <div>
            {coffees.length === 0 ? (
              <Card className="text-center py-12">
                <div className="text-5xl mb-4">&#9749;</div>
                <h2 className="text-xl font-semibold mb-2">Nessun caffe registrato</h2>
                <p className="text-gray-600 mb-6">
                  Inizia a registrare i caffe offerti nel gruppo
                </p>
                <Button onClick={() => setShowAddCoffeeModal(true)}>
                  + Registra il primo caffe
                </Button>
              </Card>
            ) : (
              <div className="space-y-3">
                {coffees.map((coffee) => (
                  <Card key={coffee.id} className="p-4">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                      <div className="flex-1">
                        <div className="font-medium">
                          <span className="text-amber-600">{coffee.offerer.name}</span>
                          {' '}&rarr;{' '}
                          <span>{coffee.receiver.name}</span>
                        </div>
                        <div className="text-sm text-gray-600">
                          {coffee.quantity} caffe &middot; {formatDate(coffee.date)}
                          {coffee.notes && ` &middot; ${coffee.notes}`}
                        </div>
                      </div>
                      {(coffee.offerer.id === session?.user?.id || group.userRole === 'admin') && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setCoffeeToDelete(coffee.id);
                            setShowDeleteModal(true);
                          }}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          Elimina
                        </Button>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'stats' && stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>&#127942; Classifica Offritori</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {stats.topOfferers.map((offerer, index) => (
                    <div key={offerer.userId} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className={`w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold ${
                          index === 0 ? 'bg-yellow-400 text-yellow-900' :
                          index === 1 ? 'bg-gray-300 text-gray-700' :
                          index === 2 ? 'bg-amber-600 text-white' :
                          'bg-gray-100 text-gray-600'
                        }`}>
                          {index + 1}
                        </span>
                        <span>{offerer.userName}</span>
                      </div>
                      <span className="font-semibold">{offerer.coffeesOffered} caffe</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>&#128176; Bilancio Membri</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {stats.memberStats.map((member) => (
                    <div key={member.userId} className="flex items-center justify-between">
                      <span>{member.userName}</span>
                      <div className="text-right">
                        <span className={`font-semibold ${
                          member.balance > 0 ? 'text-green-600' :
                          member.balance < 0 ? 'text-red-600' :
                          'text-gray-600'
                        }`}>
                          {member.balance > 0 ? '+' : ''}{member.balance}
                        </span>
                        <div className="text-xs text-gray-500">
                          {member.coffeesOffered} offerti, {member.coffeesReceived} ricevuti
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'members' && (
          <div>
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle>Membri del gruppo</CardTitle>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-gray-600">Codice invito:</span>
                    <code className="bg-gray-100 px-2 py-1 rounded font-mono">{group.inviteCode}</code>
                    <Button variant="ghost" size="sm" onClick={copyInviteCode}>
                      Copia
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {group.members.map((member) => (
                    <div key={member.id} className="flex items-center justify-between py-2 border-b last:border-0">
                      <div>
                        <div className="font-medium">{member.name}</div>
                        <div className="text-sm text-gray-600">{member.email}</div>
                      </div>
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        member.role === 'admin'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-gray-100 text-gray-700'
                      }`}>
                        {member.role === 'admin' ? 'Admin' : 'Membro'}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </main>

      {/* Add Coffee Modal */}
      <Modal
        isOpen={showAddCoffeeModal}
        onClose={() => setShowAddCoffeeModal(false)}
        title="Registra caffe offerto"
      >
        <form onSubmit={handleAddCoffee} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              A chi hai offerto?
            </label>
            <select
              value={receiverId}
              onChange={(e) => setReceiverId(e.target.value)}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="">Seleziona un membro</option>
              {group.members
                .filter((m) => m.id !== session?.user?.id)
                .map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
            </select>
          </div>

          <Input
            type="number"
            label="Quanti caffe?"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            min="1"
            required
          />

          <Input
            type="date"
            label="Data"
            value={coffeeDate}
            onChange={(e) => setCoffeeDate(e.target.value)}
            required
          />

          <Input
            label="Note (opzionale)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Es: Caffe della mattina"
          />

          <div className="flex gap-2 justify-end">
            <Button type="button" variant="secondary" onClick={() => setShowAddCoffeeModal(false)}>
              Annulla
            </Button>
            <Button type="submit" loading={submitting}>
              Registra
            </Button>
          </div>
        </form>
      </Modal>

      {/* Invite Modal */}
      <Modal
        isOpen={showInviteModal}
        onClose={() => setShowInviteModal(false)}
        title="Invita un membro"
      >
        <div className="space-y-4">
          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600 mb-2">Condividi questo codice:</p>
            <div className="flex items-center gap-2">
              <code className="flex-1 bg-white px-3 py-2 rounded border font-mono text-lg text-center">
                {group.inviteCode}
              </code>
              <Button variant="secondary" onClick={copyInviteCode}>
                Copia
              </Button>
            </div>
          </div>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-white text-gray-500">oppure</span>
            </div>
          </div>

          <form onSubmit={handleInvite} className="space-y-4">
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                {error}
              </div>
            )}

            <Input
              type="email"
              label="Invita via email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="email@esempio.com"
            />

            <div className="flex gap-2 justify-end">
              <Button type="button" variant="secondary" onClick={() => setShowInviteModal(false)}>
                Chiudi
              </Button>
              <Button type="submit" loading={submitting} disabled={!inviteEmail}>
                Invita
              </Button>
            </div>
          </form>
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setCoffeeToDelete(null);
        }}
        title="Conferma eliminazione"
      >
        <p className="text-gray-600 mb-6">
          Sei sicuro di voler eliminare questo caffe? L azione non puo essere annullata.
        </p>
        <div className="flex gap-2 justify-end">
          <Button
            variant="secondary"
            onClick={() => {
              setShowDeleteModal(false);
              setCoffeeToDelete(null);
            }}
          >
            Annulla
          </Button>
          <Button variant="danger" onClick={handleDeleteCoffee}>
            Elimina
          </Button>
        </div>
      </Modal>
    </div>
  );
}
