import { NextRequest, NextResponse } from 'next/server';
import { db, coffeeOffers, groupMembers } from '@/lib/db';
import { getSession } from '@/lib/server-utils';
import { eq, and } from 'drizzle-orm';

// DELETE - Delete a coffee offer
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ groupId: string; coffeeId: string }> }
) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    }

    const { groupId, coffeeId } = await params;

    // Check membership
    const [membership] = await db.select().from(groupMembers).where(and(
        eq(groupMembers.groupId, groupId),
        eq(groupMembers.userId, session.user.id)
      )).limit(1);

    if (!membership) {
      return NextResponse.json(
        { error: 'Non sei membro di questo gruppo' },
        { status: 403 }
      );
    }

    // Get coffee offer
    const [offer] = await db.select().from(coffeeOffers).where(eq(coffeeOffers.id, coffeeId)).limit(1);

    if (!offer) {
      return NextResponse.json(
        { error: 'Caffè non trovato' },
        { status: 404 }
      );
    }

    // Only offerer or admin can delete
    if (offer.offererId !== session.user.id && membership.role !== 'admin') {
      return NextResponse.json(
        { error: 'Non hai i permessi per eliminare questo caffè' },
        { status: 403 }
      );
    }

    await db.delete(coffeeOffers).where(eq(coffeeOffers.id, coffeeId));

    return NextResponse.json({ message: 'Caffè eliminato' });
  } catch (error) {
    console.error('Error deleting coffee offer:', error);
    return NextResponse.json(
      { error: 'Errore nell\'eliminazione del caffè' },
      { status: 500 }
    );
  }
}

// PATCH - Update a coffee offer
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ groupId: string; coffeeId: string }> }
) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    }

    const { groupId, coffeeId } = await params;
    const { quantity, notes } = await request.json();

    // Check membership
    const [membership] = await db.select().from(groupMembers).where(and(
        eq(groupMembers.groupId, groupId),
        eq(groupMembers.userId, session.user.id)
      )).limit(1);

    if (!membership) {
      return NextResponse.json(
        { error: 'Non sei membro di questo gruppo' },
        { status: 403 }
      );
    }

    // Get coffee offer
    const [offer] = await db.select().from(coffeeOffers).where(eq(coffeeOffers.id, coffeeId)).limit(1);

    if (!offer) {
      return NextResponse.json(
        { error: 'Caffè non trovato' },
        { status: 404 }
      );
    }

    // Only offerer or admin can update
    if (offer.offererId !== session.user.id && membership.role !== 'admin') {
      return NextResponse.json(
        { error: 'Non hai i permessi per modificare questo caffè' },
        { status: 403 }
      );
    }

    const [updated] = await db
      .update(coffeeOffers)
      .set({ quantity, notes })
      .where(eq(coffeeOffers.id, coffeeId))
      .returning();

    return NextResponse.json(updated);
  } catch (error) {
    console.error('Error updating coffee offer:', error);
    return NextResponse.json(
      { error: 'Errore nell\'aggiornamento del caffè' },
      { status: 500 }
    );
  }
}
