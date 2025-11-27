// In-memory mock database for testing
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

export interface MockUser {
  id: string;
  email: string;
  name: string;
  password: string;
  createdAt: Date;
}

export interface MockGroup {
  id: string;
  name: string;
  description: string | null;
  createdBy: string;
  inviteCode: string;
  createdAt: Date;
}

export interface MockGroupMember {
  id: string;
  groupId: string;
  userId: string;
  role: string;
  joinedAt: Date;
}

export interface MockCoffeeOffer {
  id: string;
  groupId: string;
  offererId: string;
  receiverId: string;
  quantity: number;
  date: string;
  notes: string | null;
  createdAt: Date;
}

export interface MockPendingInvite {
  id: string;
  groupId: string;
  email: string;
  invitedBy: string;
  createdAt: Date;
}

class MockDatabase {
  users: MockUser[] = [];
  groups: MockGroup[] = [];
  groupMembers: MockGroupMember[] = [];
  coffeeOffers: MockCoffeeOffer[] = [];
  pendingInvites: MockPendingInvite[] = [];

  reset() {
    this.users = [];
    this.groups = [];
    this.groupMembers = [];
    this.coffeeOffers = [];
    this.pendingInvites = [];
  }

  // User operations
  async createUser(email: string, password: string, name: string): Promise<MockUser> {
    const hashedPassword = await bcrypt.hash(password, 10);
    const user: MockUser = {
      id: uuidv4(),
      email,
      name,
      password: hashedPassword,
      createdAt: new Date(),
    };
    this.users.push(user);
    return user;
  }

  findUserByEmail(email: string): MockUser | undefined {
    return this.users.find(u => u.email === email);
  }

  findUserById(id: string): MockUser | undefined {
    return this.users.find(u => u.id === id);
  }

  // Group operations
  createGroup(name: string, description: string | null, createdBy: string): MockGroup {
    const group: MockGroup = {
      id: uuidv4(),
      name,
      description,
      createdBy,
      inviteCode: uuidv4().slice(0, 8).toUpperCase(),
      createdAt: new Date(),
    };
    this.groups.push(group);
    return group;
  }

  findGroupById(id: string): MockGroup | undefined {
    return this.groups.find(g => g.id === id);
  }

  findGroupByInviteCode(code: string): MockGroup | undefined {
    return this.groups.find(g => g.inviteCode === code.toUpperCase());
  }

  deleteGroup(id: string): boolean {
    const index = this.groups.findIndex(g => g.id === id);
    if (index !== -1) {
      this.groups.splice(index, 1);
      this.groupMembers = this.groupMembers.filter(m => m.groupId !== id);
      this.coffeeOffers = this.coffeeOffers.filter(c => c.groupId !== id);
      return true;
    }
    return false;
  }

  // Group member operations
  addGroupMember(groupId: string, userId: string, role: string = 'member'): MockGroupMember {
    const member: MockGroupMember = {
      id: uuidv4(),
      groupId,
      userId,
      role,
      joinedAt: new Date(),
    };
    this.groupMembers.push(member);
    return member;
  }

  findGroupMember(groupId: string, userId: string): MockGroupMember | undefined {
    return this.groupMembers.find(m => m.groupId === groupId && m.userId === userId);
  }

  getGroupMembers(groupId: string): MockGroupMember[] {
    return this.groupMembers.filter(m => m.groupId === groupId);
  }

  getUserGroups(userId: string): MockGroupMember[] {
    return this.groupMembers.filter(m => m.userId === userId);
  }

  // Coffee offer operations
  createCoffeeOffer(
    groupId: string,
    offererId: string,
    receiverId: string,
    quantity: number,
    date: string,
    notes: string | null
  ): MockCoffeeOffer {
    const offer: MockCoffeeOffer = {
      id: uuidv4(),
      groupId,
      offererId,
      receiverId,
      quantity,
      date,
      notes,
      createdAt: new Date(),
    };
    this.coffeeOffers.push(offer);
    return offer;
  }

  getGroupCoffeeOffers(groupId: string): MockCoffeeOffer[] {
    return this.coffeeOffers.filter(c => c.groupId === groupId);
  }

  findCoffeeOfferById(id: string): MockCoffeeOffer | undefined {
    return this.coffeeOffers.find(c => c.id === id);
  }

  deleteCoffeeOffer(id: string): boolean {
    const index = this.coffeeOffers.findIndex(c => c.id === id);
    if (index !== -1) {
      this.coffeeOffers.splice(index, 1);
      return true;
    }
    return false;
  }

  // Pending invite operations
  createPendingInvite(groupId: string, email: string, invitedBy: string): MockPendingInvite {
    const invite: MockPendingInvite = {
      id: uuidv4(),
      groupId,
      email,
      invitedBy,
      createdAt: new Date(),
    };
    this.pendingInvites.push(invite);
    return invite;
  }

  findPendingInvite(groupId: string, email: string): MockPendingInvite | undefined {
    return this.pendingInvites.find(i => i.groupId === groupId && i.email === email);
  }

  getPendingInvitesByEmail(email: string): MockPendingInvite[] {
    return this.pendingInvites.filter(i => i.email === email);
  }

  deletePendingInvite(id: string): boolean {
    const index = this.pendingInvites.findIndex(i => i.id === id);
    if (index !== -1) {
      this.pendingInvites.splice(index, 1);
      return true;
    }
    return false;
  }
}

export const mockDb = new MockDatabase();
