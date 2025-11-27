import { NextRequest, NextResponse } from 'next/server';
import { db, coffeeGroups, groupMembers } from '@/lib/db';
import { getSession, generateInviteCode } from '@/lib/server-utils';
import { eq } from 'drizzle-orm';

// GET - List user's groups
export async function GET() {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    }

    const userGroups = await db.select().from(groupMembers).where(eq(groupMembers.userId, session.user.id));

    // Handle the case where 'with' might not work due to missing relations
    // Fallback to manual join
    const memberships = await db
      .select()
      .from(groupMembers)
      .where(eq(groupMembers.userId, session.user.id));

    const groups = await Promise.all(
      memberships.map(async (membership) => {
        const [group] = await db
          .select()
          .from(coffeeGroups)
          .where(eq(coffeeGroups.id, membership.groupId));
        return {
          ...group,
          role: membership.role,
          joinedAt: membership.joinedAt,
        };
      })
    );

    return NextResponse.json(groups);
  } catch (error) {
    console.error('Error fetching groups:', error);
    return NextResponse.json(
      { error: 'Errore nel recupero dei gruppi' },
      { status: 500 }
    );
  }
}

// POST - Create a new group
export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Non autenticato' }, { status: 401 });
    }

    const { name, description } = await request.json();

    if (!name) {
      return NextResponse.json(
        { error: 'Il nome del gruppo è obbligatorio' },
        { status: 400 }
      );
    }

    // Create group
    const [newGroup] = await db
      .insert(coffeeGroups)
      .values({
        name,
        description,
        createdBy: session.user.id,
        inviteCode: generateInviteCode(),
      })
      .returning();

    // Add creator as admin
    await db.insert(groupMembers).values({
      groupId: newGroup.id,
      userId: session.user.id,
      role: 'admin',
    });

    return NextResponse.json(newGroup, { status: 201 });
  } catch (error) {
    console.error('Error creating group:', error);
    return NextResponse.json(
      { error: 'Errore nella creazione del gruppo' },
      { status: 500 }
    );
  }
}
