import { NextRequest, NextResponse } from 'next/server';
import { db, coffeeOffers, groupMembers, users } from '@/lib/db';
import { getSession } from '@/lib/server-utils';
import { eq, and, desc } from 'drizzle-orm';

// GET - List coffee offers for a group
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ groupId: string }> }
) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    }

    const { groupId } = await params;
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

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

    // Get coffee offers with user details
    const offers = await db
      .select({
        id: coffeeOffers.id,
        quantity: coffeeOffers.quantity,
        date: coffeeOffers.date,
        notes: coffeeOffers.notes,
        createdAt: coffeeOffers.createdAt,
        offererId: coffeeOffers.offererId,
        receiverId: coffeeOffers.receiverId,
      })
      .from(coffeeOffers)
      .where(eq(coffeeOffers.groupId, groupId))
      .orderBy(desc(coffeeOffers.date), desc(coffeeOffers.createdAt));

    // Enrich with user names
    const enrichedOffers = await Promise.all(
      offers.map(async (offer) => {
        const [offerer] = await db
          .select({ id: users.id, name: users.name })
          .from(users)
          .where(eq(users.id, offer.offererId));
        const [receiver] = await db
          .select({ id: users.id, name: users.name })
          .from(users)
          .where(eq(users.id, offer.receiverId));
        return {
          ...offer,
          offerer,
          receiver,
        };
      })
    );

    return NextResponse.json(enrichedOffers);
  } catch (error) {
    console.error('Error fetching coffee offers:', error);
    return NextResponse.json(
      { error: 'Errore nel recupero dei caffè' },
      { status: 500 }
    );
  }
}

// POST - Add a coffee offer
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ groupId: string }> }
) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    }

    const { groupId } = await params;
    const { receiverId, quantity, date, notes } = await request.json();

    if (!receiverId || !quantity || !date) {
      return NextResponse.json(
        { error: 'Destinatario, quantità e data sono obbligatori' },
        { status: 400 }
      );
    }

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

    // Check receiver is also a member
    const [receiverMembership] = await db.select().from(groupMembers).where(and(
        eq(groupMembers.groupId, groupId),
        eq(groupMembers.userId, receiverId)
      )).limit(1);

    if (!receiverMembership) {
      return NextResponse.json(
        { error: 'Il destinatario non è membro del gruppo' },
        { status: 400 }
      );
    }

    const [newOffer] = await db
      .insert(coffeeOffers)
      .values({
        groupId,
        offererId: session.user.id,
        receiverId,
        quantity,
        date,
        notes,
      })
      .returning();

    return NextResponse.json(newOffer, { status: 201 });
  } catch (error) {
    console.error('Error creating coffee offer:', error);
    return NextResponse.json(
      { error: 'Errore nella registrazione del caffè' },
      { status: 500 }
    );
  }
}
