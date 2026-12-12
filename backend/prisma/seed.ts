import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function daysFromNow(days: number, hour: number, minute = 0): Date {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, minute, 0, 0);
  return date;
}

async function main() {
  const adminPasswordHash = await bcrypt.hash('Admin@123', 10);
  const userPasswordHash = await bcrypt.hash('User@123', 10);

  await prisma.user.upsert({
    where: { email: 'admin@eventbook.com' },
    update: {},
    create: {
      name: 'Event Admin',
      email: 'admin@eventbook.com',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
    },
  });

  await prisma.user.upsert({
    where: { email: 'alex@eventbook.com' },
    update: {},
    create: {
      name: 'Alex Morgan',
      email: 'alex@eventbook.com',
      passwordHash: userPasswordHash,
      role: 'USER',
    },
  });

  const sampleEvents = [
    {
      eventCode: 'CON-2027-01',
      name: 'Midnight Echoes World Tour',
      venue: 'Starlight Arena, Bengaluru',
      category: 'concert',
      dateTime: daysFromNow(14, 19, 30),
      ticketPrice: 79.99,
      seatsAvailable: 120,
    },
    {
      eventCode: 'TECH-2027-02',
      name: 'Cloud & AI Systems Summit',
      venue: 'Convention Center Hall B, Hyderabad',
      category: 'conference',
      dateTime: daysFromNow(21, 9, 0),
      ticketPrice: 149.0,
      seatsAvailable: 85,
    },
    {
      eventCode: 'SPT-2027-03',
      name: 'Premier T20 Night Clash',
      venue: 'Chinnaswamy Stadium, Bengaluru',
      category: 'sports',
      dateTime: daysFromNow(10, 18, 0),
      ticketPrice: 45.0,
      seatsAvailable: 240,
    },
    {
      eventCode: 'THT-2027-04',
      name: 'The Glass Symphony',
      venue: 'Grand Royal Opera House, Mumbai',
      category: 'theatre',
      dateTime: daysFromNow(30, 20, 0),
      ticketPrice: 65.5,
      seatsAvailable: 42,
    },
    {
      eventCode: 'CON-2027-05',
      name: 'Acoustic Horizon Unplugged',
      venue: 'Indigo Courtyard, Chennai',
      category: 'concert',
      dateTime: daysFromNow(7, 20, 30),
      ticketPrice: 35.0,
      seatsAvailable: 0,
    },
    {
      eventCode: 'CONF-2027-06',
      name: 'Craftsmanship & TDD Symposium',
      venue: 'Innovation Hub Auditorium, Pune',
      category: 'conference',
      dateTime: daysFromNow(45, 10, 0),
      ticketPrice: 99.0,
      seatsAvailable: 60,
    },
  ];

  for (const event of sampleEvents) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: {},
      create: event,
    });
  }

  console.log('Seed completed successfully.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
