import { NextRequest, NextResponse } from 'next/server';
import { db, coffeeGroups, groupMembers } from '@/lib/db';
import { getSession } from '@/lib/server-utils';
import { eq, and } from 'drizzle-orm';

// POST - Join a group with invite code
export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    }

    const { inviteCode } = await request.json();

    if (!inviteCode) {
      return NextResponse.json(
        { error: 'Codice invito obbligatorio' },
        { status: 400 }
      );
    }

    // Find group by invite code
    const [group] = await db.select().from(coffeeGroups).where(eq(coffeeGroups.inviteCode, inviteCode.toUpperCase())).limit(1);

    if (!group) {
      return NextResponse.json(
        { error: 'Codice invito non valido' },
        { status: 404 }
      );
    }

    // Check if already a member
    const [existingMembership] = await db.select().from(groupMembers).where(and(
        eq(groupMembers.groupId, group.id),
        eq(groupMembers.userId, session.user.id)
      )).limit(1);

    if (existingMembership) {
      return NextResponse.json(
        { error: 'Sei già membro di questo gruppo' },
        { status: 400 }
      );
    }

    // Add user to group
    await db.insert(groupMembers).values({
      groupId: group.id,
      userId: session.user.id,
      role: 'member',
    });

    return NextResponse.json({ message: 'Unito al gruppo con successo', group });
  } catch (error) {
    console.error('Error joining group:', error);
    return NextResponse.json(
      { error: 'Errore nell\'unirsi al gruppo' },
      { status: 500 }
    );
  }
}
