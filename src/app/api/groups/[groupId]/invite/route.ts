import { NextRequest, NextResponse } from 'next/server';
import { db, groupMembers, pendingInvites, users, coffeeGroups } from '@/lib/db';
import { getSession } from '@/lib/server-utils';
import { eq, and } from 'drizzle-orm';

// POST - Invite a user to the group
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
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json(
        { error: 'Email obbligatoria' },
        { status: 400 }
      );
    }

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

    // Check if user exists
    const [existingUser] = await db.select().from(users).where(eq(users.email, email)).limit(1);

    if (existingUser) {
      // Check if already a member
      const [existingMembership] = await db.select().from(groupMembers).where(and(
          eq(groupMembers.groupId, groupId),
          eq(groupMembers.userId, existingUser.id)
        )).limit(1);

      if (existingMembership) {
        return NextResponse.json(
          { error: 'L\'utente è già membro del gruppo' },
          { status: 400 }
        );
      }

      // Add user directly
      await db.insert(groupMembers).values({
        groupId,
        userId: existingUser.id,
        role: 'member',
      });

      return NextResponse.json({ message: 'Utente aggiunto al gruppo' });
    }

    // Check if already invited
    const [existingInvite] = await db.select().from(pendingInvites).where(and(
        eq(pendingInvites.groupId, groupId),
        eq(pendingInvites.email, email)
      )).limit(1);

    if (existingInvite) {
      return NextResponse.json(
        { error: 'Utente già invitato' },
        { status: 400 }
      );
    }

    // Create pending invite
    await db.insert(pendingInvites).values({
      groupId,
      email,
      invitedBy: session.user.id,
    });

    return NextResponse.json({ message: 'Invito inviato (l\'utente dovrà registrarsi)' });
  } catch (error) {
    console.error('Error inviting user:', error);
    return NextResponse.json(
      { error: 'Errore nell\'invito dell\'utente' },
      { status: 500 }
    );
  }
}
