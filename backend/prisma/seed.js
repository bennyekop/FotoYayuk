/**
 * Database Seed Script
 * Creates initial admin user and sample data
 */

const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Create Admin User
  const adminEmail = 'admin@example.com';
  const adminPassword = 'admin123';
  
  const existingAdmin = await prisma.user.findUnique({
    where: { email: adminEmail },
  });

  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash(adminPassword, 12);
    
    const admin = await prisma.user.create({
      data: {
        email: adminEmail,
        password: hashedPassword,
        role: 'ADMIN',
      },
    });
    
    console.log(`✅ Admin user created: ${admin.email}`);
  } else {
    console.log(`ℹ️  Admin user already exists: ${adminEmail}`);
  }

  // Create Sample Photographer
  const photographerEmail = 'photographer@example.com';
  const photographerPassword = 'photo123';
  
  const existingPhotographer = await prisma.user.findUnique({
    where: { email: photographerEmail },
  });

  if (!existingPhotographer) {
    const hashedPassword = await bcrypt.hash(photographerPassword, 12);
    
    const photographer = await prisma.user.create({
      data: {
        email: photographerEmail,
        password: hashedPassword,
        role: 'PHOTOGRAPHER',
      },
    });
    
    console.log(`✅ Photographer user created: ${photographer.email}`);
    
    // Create Sample Event
    const sampleEvent = await prisma.event.create({
      data: {
        photographerId: photographer.id,
        name: 'Sample Wedding 2024',
        slug: 'sample-wedding-2024',
        primaryColor: '#E91E63',
        secondaryColor: '#9C27B0',
        eventDescription: 'Join us in celebrating the wedding of John & Jane. Thank you for being part of our special day!',
        eventDate: new Date('2024-06-15'),
        location: 'Grand Hotel, New York',
        status: 'PUBLISHED',
      },
    });
    
    console.log(`✅ Sample event created: ${sampleEvent.name}`);
  } else {
    console.log(`ℹ️  Photographer user already exists: ${photographerEmail}`);
  }

  console.log('🎉 Database seed completed!');
  console.log('');
  console.log('📝 Login Credentials:');
  console.log('   Admin:        admin@example.com / admin123');
  console.log('   Photographer: photographer@example.com / photo123');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
