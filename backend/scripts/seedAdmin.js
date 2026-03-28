/**
 * Seed Admin User Script
 * Run: node scripts/seedAdmin.js
 */
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

async function seedAdmin() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB Connected');

    const adminEmail = 'admin@gmail.com';
    const adminPassword = 'Admin123';

    // Check if admin already exists
    const existing = await User.findOne({ email: adminEmail });
    if (existing) {
      // Update role to admin if exists
      existing.role = 'admin';
      existing.emailVerified = true;
      await existing.save();
      console.log('✅ Admin user already exists. Role updated to admin.');
      process.exit(0);
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(adminPassword, salt);

    const admin = new User({
      name: 'Admin',
      email: adminEmail,
      password: hashedPassword,
      phone: '9999999999',
      role: 'admin',
      emailVerified: true,
      isActive: true,
    });

    await admin.save();
    console.log('✅ Admin user created successfully!');
    console.log('   Email:', adminEmail);
    console.log('   Password:', adminPassword);
    process.exit(0);
  } catch (err) {
    console.error('❌ Error seeding admin:', err.message);
    process.exit(1);
  }
}

seedAdmin();
