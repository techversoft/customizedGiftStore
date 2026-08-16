import mongoose from 'mongoose';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import User from './models/User.js';
import SellerProfile from './models/SellerProfile.js';
import Category from './models/Category.js';
import Product from './models/Product.js';
import Review from './models/Review.js';
import Cart from './models/Cart.js';
import Order from './models/Order.js';
import PayoutRequest from './models/PayoutRequest.js';
import SellerBalance from './models/SellerBalance.js';
import PayoutTransaction from './models/PayoutTransaction.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Original 12 categories
const originalCategories = [
  { name: 'Birthday Gifts', slug: 'birthday-gifts', image: 'https://images.unsplash.com/photo-1513201099705-a9746e1e201f?auto=format&fit=crop&q=80&w=300', description: 'Personalized birthday boxes, frames, and custom items' },
  { name: 'Anniversary Gifts', slug: 'anniversary-gifts', image: 'https://images.unsplash.com/photo-1515934751635-c81c6bc9a2d8?auto=format&fit=crop&q=80&w=300', description: 'Express love with engraved names, plaques and custom gift hampers' },
  { name: 'Corporate Gifts', slug: 'corporate-gifts', image: 'https://images.unsplash.com/photo-1527018601619-a508a2be00cd?auto=format&fit=crop&q=80&w=300', description: 'Custom printed journals, mugs, and pen sets' },
  { name: 'Personalized Mugs', slug: 'personalized-mugs', image: 'https://images.unsplash.com/photo-1572195577046-2f25894c06fc?auto=format&fit=crop&q=80&w=300', description: 'High quality ceramic mugs with customized photos' },
  { name: 'Custom Frames', slug: 'custom-frames', image: 'https://images.unsplash.com/photo-1543157148-f68f2ead53be?auto=format&fit=crop&q=80&w=300', description: 'Wooden frames, collage templates and tabletop frames' },
  { name: 'Surprise Boxes', slug: 'surprise-boxes', image: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&q=80&w=300', description: 'Deluxe multi-layered explosion boxes filled with messages' },
  { name: 'Custom Keychains', slug: 'custom-keychains', image: 'https://images.unsplash.com/photo-1582139329536-e7284fece509?auto=format&fit=crop&q=80&w=300', description: 'Metal, wood, and acrylic custom name keychains' },
  { name: 'Photo Cushions', slug: 'photo-cushions', image: 'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&q=80&w=300', description: 'Soft cushions with personalized high-resolution photos' },
  { name: 'Wooden Plaques', slug: 'wooden-plaques', image: 'https://images.unsplash.com/photo-1606293926075-69a00dbfde81?auto=format&fit=crop&q=80&w=300', description: 'Beautifully engraved wooden panels and plaques' },
  { name: 'Chocolate Hampers', slug: 'chocolate-hampers', image: 'https://images.unsplash.com/photo-1549007994-cb92ca817bc7?auto=format&fit=crop&q=80&w=300', description: 'Chocolates coupled with custom flowers and greeting cards' },
  { name: 'Magic LED Lamps', slug: 'magic-led-lamps', image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&q=80&w=300', description: 'Night light lamps with customized engraved name acrylics' },
  { name: 'Handmade Cards', slug: 'handmade-cards', image: 'https://images.unsplash.com/photo-1516962215378-7fa2e137ae93?auto=format&fit=crop&q=80&w=300', description: 'Artfully designed cards with personal message inserts' }
];

// Map a product's name/sku to the correct original category name
const getCategoryNameForProduct = (productName) => {
  const name = productName.toLowerCase();
  
  // Category 1 products map
  if (name.includes('mug')) {
    return 'Personalized Mugs';
  }
  if (name.includes('keychain')) {
    return 'Custom Keychains';
  }
  if (name.includes('wallet') || name.includes('sling bag')) {
    return 'Birthday Gifts';
  }
  if (
    name.includes('bottle') ||
    name.includes('flask') ||
    name.includes('diary') ||
    name.includes('pen') ||
    name.includes('desk set') ||
    name.includes('tech organizer') ||
    name.includes('laptop sleeve') ||
    name.includes('card holder') ||
    name.includes('gift box') ||
    name.includes('combo box') ||
    name.includes('duffle bag') ||
    name.includes('toiletry') ||
    name.includes('luggage tag')
  ) {
    return 'Corporate Gifts';
  }

  // Category 2 products map
  if (name.includes('frame') || name.includes('collage')) {
    return 'Custom Frames';
  }
  if (
    name.includes('name plate') ||
    name.includes('clock') ||
    name.includes('plaque') ||
    name.includes('key holder') ||
    name.includes('coasters') ||
    name.includes('beer caddy') ||
    name.includes('jewelry box') ||
    name.includes('wall art') ||
    name.includes('cards box')
  ) {
    return 'Wooden Plaques';
  }
  if (
    name.includes('calendar') ||
    name.includes('mobile stand') ||
    name.includes('desk organizer') ||
    name.includes('pen holder') ||
    name.includes('trophy') ||
    name.includes('block set')
  ) {
    return 'Corporate Gifts';
  }

  // Fallback
  return 'Birthday Gifts';
};

const runSeeding = async () => {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB Connected.');

    // 1. Clear out old database data
    console.log('Clearing old mock data from database...');
    await Product.deleteMany({});
    await Review.deleteMany({});
    await Order.deleteMany({});
    await PayoutRequest.deleteMany({});
    await PayoutTransaction.deleteMany({});
    await SellerBalance.deleteMany({});
    await Cart.deleteMany({});
    await SellerProfile.deleteMany({});
    await User.deleteMany({ role: 'seller' });
    await Category.deleteMany({});
    console.log('Old mock data cleared.');

    // 2. Create the 12 original categories
    console.log('Seeding original categories...');
    const createdCategories = await Category.insertMany(originalCategories);
    console.log('Categories seeded.');

    // Helper map of category names to database ObjectIds
    const categoryMap = {};
    createdCategories.forEach(cat => {
      categoryMap[cat.name] = cat._id;
    });

    // 3. Load Seller Data from files
    const seller1DataPath = path.join(__dirname, 'data', 'seller1-data.json');
    const seller2DataPath = path.join(__dirname, 'data', 'seller2-data.json');

    const seller1Data = JSON.parse(fs.readFileSync(seller1DataPath, 'utf-8'));
    const seller2Data = JSON.parse(fs.readFileSync(seller2DataPath, 'utf-8'));

    // 4. Register Seller 1
    console.log(`Registering Seller 1: ${seller1Data.sellerInfo.shopName}...`);
    const user1 = await User.create({
      name: seller1Data.sellerInfo.name,
      email: seller1Data.sellerInfo.email.toLowerCase(),
      password: seller1Data.credentials.password,
      role: 'seller',
      phoneNumber: seller1Data.sellerInfo.phoneNumber,
    });

    const profile1 = await SellerProfile.create({
      user: user1._id,
      shopName: seller1Data.sellerInfo.shopName,
      shopDescription: seller1Data.sellerInfo.shopDescription,
      address: seller1Data.sellerInfo.address,
      gstin: seller1Data.sellerInfo.gstin,
      isApproved: false,
    });

    await Cart.create({ user: user1._id, items: [] });
    console.log('Seller 1 registered (Pending Approval).');

    // 5. Register Seller 2
    console.log(`Registering Seller 2: ${seller2Data.sellerInfo.shopName}...`);
    const user2 = await User.create({
      name: seller2Data.sellerInfo.name,
      email: seller2Data.sellerInfo.email.toLowerCase(),
      password: seller2Data.credentials.password,
      role: 'seller',
      phoneNumber: seller2Data.sellerInfo.phoneNumber,
    });

    const profile2 = await SellerProfile.create({
      user: user2._id,
      shopName: seller2Data.sellerInfo.shopName,
      shopDescription: seller2Data.sellerInfo.shopDescription,
      address: seller2Data.sellerInfo.address,
      gstin: seller2Data.sellerInfo.gstin,
      isApproved: false,
    });

    await Cart.create({ user: user2._id, items: [] });
    console.log('Seller 2 registered (Pending Approval).');

    // 6. Admin Approval workflow for Sellers
    console.log('Approving Seller 1 and Seller 2 via existing admin approval logic...');
    
    // Seller 1 approval
    profile1.isApproved = true;
    await profile1.save();
    await User.findByIdAndUpdate(user1._id, { isVerified: true });
    await SellerBalance.create({ seller: user1._id, balance: 0 });
    console.log('Seller 1 approved and verified.');

    // Seller 2 approval
    profile2.isApproved = true;
    await profile2.save();
    await User.findByIdAndUpdate(user2._id, { isVerified: true });
    await SellerBalance.create({ seller: user2._id, balance: 0 });
    console.log('Seller 2 approved and verified.');

    // 7. Seed Products for Seller 1
    console.log(`Seeding ${seller1Data.products.length} products for Seller 1...`);
    for (const p of seller1Data.products) {
      const targetCategoryName = getCategoryNameForProduct(p.name);
      const categoryId = categoryMap[targetCategoryName];

      const product = new Product({
        seller: user1._id,
        name: p.name,
        slug: p.slug,
        description: p.description,
        price: p.price,
        compareAtPrice: p.compareAtPrice,
        category: categoryId,
        images: p.images,
        stock: p.stock,
        customizationFields: p.customizationFields,
        isApproved: false,
        status: 'Pending Approval',
        isActive: true,
      });

      const savedProduct = await product.save();

      // Approve the product using the admin approval logic
      savedProduct.isApproved = true;
      savedProduct.status = savedProduct.stock > 0 ? 'Active' : 'Approved';
      await savedProduct.save();
    }
    console.log('Seller 1 products seeded and approved.');

    // 8. Seed Products for Seller 2
    console.log(`Seeding ${seller2Data.products.length} products for Seller 2...`);
    for (const p of seller2Data.products) {
      const targetCategoryName = getCategoryNameForProduct(p.name);
      const categoryId = categoryMap[targetCategoryName];

      const product = new Product({
        seller: user2._id,
        name: p.name,
        slug: p.slug,
        description: p.description,
        price: p.price,
        compareAtPrice: p.compareAtPrice,
        category: categoryId,
        images: p.images,
        stock: p.stock,
        customizationFields: p.customizationFields,
        isApproved: false,
        status: 'Pending Approval',
        isActive: true,
      });

      const savedProduct = await product.save();

      // Approve the product using the admin approval logic
      savedProduct.isApproved = true;
      savedProduct.status = savedProduct.stock > 0 ? 'Active' : 'Approved';
      await savedProduct.save();
    }
    console.log('Seller 2 products seeded and approved.');

    console.log('==================================================');
    console.log('Database Seeding with Original Categories Completed Successfully!');
    console.log('==================================================');

    await mongoose.connection.close();
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
};

runSeeding();
