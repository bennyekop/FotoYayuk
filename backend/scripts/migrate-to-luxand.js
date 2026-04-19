/**
 * Luxand Migration Script
 * Migrates existing photos to use Luxand face recognition
 * 
 * Usage: 
 *   node scripts/migrate-to-luxand.js [eventId]
 * 
 * If eventId is provided, only migrates photos for that event.
 * Otherwise migrates all processed photos.
 */

require('dotenv').config();
const prisma = require('../config/database');
const luxandService = require('../services/luxand.service');
const path = require('path');
const fs = require('fs').promises;

async function migratePhotos(eventId = null) {
  console.log('🚀 Starting Luxand migration...\n');
  
  const where = {
    status: 'PROCESSED',
    faceDescriptors: { not: null }
  };
  
  if (eventId) {
    where.eventId = eventId;
    console.log(`📁 Migrating photos for event: ${eventId}`);
  } else {
    console.log('📁 Migrating all processed photos');
  }
  
  const photos = await prisma.photo.findMany({
    where,
    select: { id: true, url: true, eventId: true }
  });
  
  console.log(`📊 Found ${photos.length} photos to migrate\n`);
  
  if (photos.length === 0) {
    console.log('✅ No photos to migrate');
    await prisma.$disconnect();
    process.exit(0);
  }
  
  let success = 0;
  let failed = 0;
  let totalFacesEnrolled = 0;
  
  const uploadsPath = process.env.UPLOADS_PATH || '/app/uploads';
  
  for (let i = 0; i < photos.length; i++) {
    const photo = photos[i];
    const progress = Math.round(((i + 1) / photos.length) * 100);
    
    process.stdout.write(`\r📸 Processing: ${i + 1}/${photos.length} (${progress}%)`);
    
    try {
      const fullPath = path.join(uploadsPath, photo.url.replace('/uploads/', ''));
      
      // Check if file exists
      await fs.access(fullPath);
      
      const imageBuffer = await fs.readFile(fullPath);
      
      // Enroll faces with Luxand
      const personIds = await luxandService.enrollFace(imageBuffer, photo.id, photo.eventId);
      
      if (personIds && personIds.length > 0) {
        await prisma.photo.update({
          where: { id: photo.id },
          data: {
            luxandPersonIds: JSON.stringify(personIds),
            luxandApiCalls: personIds.length
          }
        });
        success++;
        totalFacesEnrolled += personIds.length;
      } else {
        failed++;
      }
      
      // Rate limiting (100ms between calls)
      await new Promise(resolve => setTimeout(resolve, 100));
      
    } catch (error) {
      failed++;
      console.error(`\n❌ Photo ${photo.id}: ${error.message}`);
    }
    
    // Log progress every 10 photos
    if ((i + 1) % 10 === 0) {
      console.log(`\n📊 Progress: ${i + 1}/${photos.length} | Success: ${success} | Failed: ${failed}`);
    }
  }
  
  console.log('\n\n✅ Migration complete!');
  console.log(`📊 Total photos: ${photos.length}`);
  console.log(`✅ Success: ${success}`);
  console.log(`❌ Failed: ${failed}`);
  console.log(`👤 Total faces enrolled: ${totalFacesEnrolled}`);
  
  if (failed > 0) {
    console.log('\n⚠️  Some photos failed to migrate. Check logs for details.');
  }
  
  await prisma.$disconnect();
  process.exit(failed > 0 ? 1 : 0);
}

// Run migration
const eventId = process.argv[2];
migratePhotos(eventId).catch(error => {
  console.error('❌ Migration failed:', error.message);
  console.error(error.stack);
  process.exit(1);
});
