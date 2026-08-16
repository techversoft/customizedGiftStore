import mongoose from 'mongoose';
import Category from '../models/Category.js';

const defaultCategories = [
  { name: 'Birthday Gifts', slug: 'birthday-gifts', image: 'https://images.unsplash.com/photo-1513201099705-a9746e1e201f?auto=format&fit=crop&q=80&w=300', description: 'Personalized birthday boxes, frames, and custom items' },
  { name: 'Anniversary Gifts', slug: 'anniversary-gifts', image: 'https://images.unsplash.com/photo-1515934751635-c81c6bc9a2d8?auto=format&fit=crop&q=80&w=300', description: 'Express love with engraved names, plaques and custom gift hampers' },
  { name: 'Corporate Gifts', slug: 'corporate-gifts', image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&q=80&w=300', description: 'Custom printed journals, mugs, and pen sets' },
  { name: 'Personalized Mugs', slug: 'personalized-mugs', image: 'https://images.unsplash.com/photo-1572195577046-2f25894c06fc?auto=format&fit=crop&q=80&w=300', description: 'High quality ceramic mugs with customized photos' },
  { name: 'Custom Frames', slug: 'custom-frames', image: 'https://images.unsplash.com/photo-1543157148-f68f2ead53be?auto=format&fit=crop&q=80&w=300', description: 'Wooden frames, collage templates and tabletop frames' },
  { name: 'Surprise Boxes', slug: 'surprise-boxes', image: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&q=80&w=300', description: 'Deluxe multi-layered explosion boxes filled with messages' },
  { name: 'Custom Keychains', slug: 'custom-keychains', image: 'https://images.unsplash.com/photo-1582139329536-e7284fece509?auto=format&fit=crop&q=80&w=300', description: 'Metal, wood, and acrylic custom name keychains' },
  { name: 'Photo Cushions', slug: 'photo-cushions', image: 'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&q=80&w=300', description: 'Soft cushions with personalized high-resolution photos' },
  { name: 'Wooden Plaques', slug: 'wooden-plaques', image: 'https://images.unsplash.com/photo-1560185007-c5ca9d2c014d?auto=format&fit=crop&q=80&w=300', description: 'Beautifully engraved wooden panels and plaques' },
  { name: 'Chocolate Hampers', slug: 'chocolate-hampers', image: 'https://images.unsplash.com/photo-1549007994-cb92ca817bc7?auto=format&fit=crop&q=80&w=300', description: 'Chocolates coupled with custom flowers and greeting cards' },
  { name: 'Magic LED Lamps', slug: 'magic-led-lamps', image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&q=80&w=300', description: 'Night light lamps with customized engraved name acrylics' },
  { name: 'Handmade Cards', slug: 'handmade-cards', image: 'https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&q=80&w=300', description: 'Artfully designed cards with personal message inserts' }
];

const connectDB = async () => {
  try {
    const options = {
      maxPoolSize: 15,
      minPoolSize: 2,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      family: 4
    };
    const conn = await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/evrly', options);
    console.log(`MongoDB Connected: ${conn.connection.host}`);

    // Seed if collection count is low
    const count = await Category.countDocuments({});
    if (count < 8) {
      console.log('Seeding default categories into database...');
      // Clean up to prevent partial duplicates
      await Category.deleteMany({ slug: { $in: defaultCategories.map(c => c.slug) } });
      await Category.insertMany(defaultCategories);
      console.log('Database categories seeded successfully.');
    }
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;
