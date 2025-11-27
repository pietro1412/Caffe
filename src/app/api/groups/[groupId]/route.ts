import { NextRequest, NextResponse } from 'next/server';
import { db, coffeeGroups, groupMembers, coffeeOffers, users } from '@/lib/db';
import { getSession } from '@/lib/server-utils';
import { eq, and } from 'drizzle-orm';

// GET - Get group details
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

    // Check if user is a member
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

    // Get group details
    const [group] = await db
      .select()
      .from(coffeeGroups)
      .where(eq(coffeeGroups.id, groupId));

    if (!group) {
      return NextResponse.json(
        { error: 'Gruppo non trovato' },
        { status: 404 }
      );
    }

    // Get members
    const members = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: groupMembers.role,
        joinedAt: groupMembers.joinedAt,
      })
      .from(groupMembers)
      .innerJoin(users, eq(users.id, groupMembers.userId))
      .where(eq(groupMembers.groupId, groupId));

    return NextResponse.json({
      ...group,
      members,
      userRole: membership.role,
    });
  } catch (error) {
    console.error('Error fetching group:', error);
    return NextResponse.json(
      { error: 'Errore nel recupero del gruppo' },
      { status: 500 }
    );
  }
}

// DELETE - Delete group (admin only)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ groupId: string }> }
) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    }

    const { groupId } = await params;

    // Check if user is admin
    const [membership] = await db.select().from(groupMembers).where(and(
        eq(groupMembers.groupId, groupId),
        eq(groupMembers.userId, session.user.id),
        eq(groupMembers.role, 'admin')
      )).limit(1);

    if (!membership) {
      return NextResponse.json(
        { error: 'Solo gli admin possono eliminare il gruppo' },
        { status: 403 }
      );
    }

    await db.delete(coffeeGroups).where(eq(coffeeGroups.id, groupId));

    return NextResponse.json({ message: 'Gruppo eliminato' });
  } catch (error) {
    console.error('Error deleting group:', error);
    return NextResponse.json(
      { error: 'Errore nell\'eliminazione del gruppo' },
      { status: 500 }
    );
  }
}

// PATCH - Update group
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ groupId: string }> }
) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    }

    const { groupId } = await params;
    const { name, description } = await request.json();

    // Check if user is admin
    const [membership] = await db.select().from(groupMembers).where(and(
        eq(groupMembers.groupId, groupId),
        eq(groupMembers.userId, session.user.id),
        eq(groupMembers.role, 'admin')
      )).limit(1);

    if (!membership) {
      return NextResponse.json(
        { error: 'Solo gli admin possono modificare il gruppo' },
        { status: 403 }
      );
    }

    const [updated] = await db
      .update(coffeeGroups)
      .set({ name, description })
      .where(eq(coffeeGroups.id, groupId))
      .returning();

    return NextResponse.json(updated);
  } catch (error) {
    console.error('Error updating group:', error);
    return NextResponse.json(
      { error: 'Errore nell\'aggiornamento del gruppo' },
      { status: 500 }
    );
  }
}
