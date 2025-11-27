import { NextRequest, NextResponse } from 'next/server';
import { db, coffeeOffers, groupMembers, users } from '@/lib/db';
import { getSession } from '@/lib/server-utils';
import { eq, and, sql, desc } from 'drizzle-orm';

// GET - Get group statistics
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

    // Get all members
    const members = await db
      .select({
        id: users.id,
        name: users.name,
      })
      .from(groupMembers)
      .innerJoin(users, eq(users.id, groupMembers.userId))
      .where(eq(groupMembers.groupId, groupId));

    // Get all offers for the group
    const offers = await db
      .select()
      .from(coffeeOffers)
      .where(eq(coffeeOffers.groupId, groupId));

    // Calculate statistics
    const stats: {
      userId: string;
      userName: string;
      coffeesOffered: number;
      coffeesReceived: number;
      balance: number;
    }[] = [];

    for (const member of members) {
      const coffeesOffered = offers
        .filter((o) => o.offererId === member.id)
        .reduce((sum, o) => sum + o.quantity, 0);

      const coffeesReceived = offers
        .filter((o) => o.receiverId === member.id)
        .reduce((sum, o) => sum + o.quantity, 0);

      stats.push({
        userId: member.id,
        userName: member.name,
        coffeesOffered,
        coffeesReceived,
        balance: coffeesOffered - coffeesReceived,
      });
    }

    // Sort by coffees offered (descending)
    const topOfferers = [...stats].sort((a, b) => b.coffeesOffered - a.coffeesOffered);

    // Sort by balance (most generous first)
    const mostGenerous = [...stats].sort((a, b) => b.balance - a.balance);

    // Total coffees in the group
    const totalCoffees = offers.reduce((sum, o) => sum + o.quantity, 0);

    // Recent activity (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentOffers = offers.filter(
      (o) => new Date(o.date) >= sevenDaysAgo
    );
    const recentCoffees = recentOffers.reduce((sum, o) => sum + o.quantity, 0);

    return NextResponse.json({
      totalCoffees,
      recentCoffees,
      memberStats: stats,
      topOfferers: topOfferers.slice(0, 5),
      mostGenerous: mostGenerous.slice(0, 5),
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    return NextResponse.json(
      { error: 'Errore nel recupero delle statistiche' },
      { status: 500 }
    );
  }
}
