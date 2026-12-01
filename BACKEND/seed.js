require('dotenv').config();
const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const Role = require('./src/models/Role');
const User = require('./src/models/User');
const Temple = require('./src/models/Temple');
const Counter = require('./src/models/Counter');
const SubscriptionPlan = require('./src/models/SubscriptionPlan');
const Subscription = require('./src/models/Subscription');
const TicketCategory = require('./src/models/TicketCategory');
const LadduProduct = require('./src/models/LadduProduct');
const Pooja = require('./src/models/Pooja');
const Employee = require('./src/models/Employee');
const Receipt = require('./src/models/Receipt');
const Payment = require('./src/models/Payment');
const Ticket = require('./src/models/Ticket');
const Donation = require('./src/models/Donation');

const seedCleanDatabase = async () => {
  const primaryUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/tirtha_db';
  const localFallback = 'mongodb://127.0.0.1:27017/tirtha_db';

  try {
    console.log('Connecting to MongoDB...');
    try {
      await mongoose.connect(primaryUri, {
        serverSelectionTimeoutMS: 5000,
      });
      console.log('✅ Connected to Primary MongoDB:', mongoose.connection.name);
    } catch (atlasErr) {
      console.warn(`⚠️ Primary MongoDB unavailable (${atlasErr.message}). Switching to local MongoDB...`);
      await mongoose.connect(localFallback, {
        serverSelectionTimeoutMS: 3000,
      });
      console.log('✅ Connected to Local MongoDB:', mongoose.connection.name);
    }

    // 1. Clear all existing data
    console.log('Clearing existing collections...');
    await Promise.all([
      Role.deleteMany({}),
      User.deleteMany({}),
      Temple.deleteMany({}),
      Counter.deleteMany({}),
      SubscriptionPlan.deleteMany({}),
      Subscription.deleteMany({}),
      TicketCategory.deleteMany({}),
      LadduProduct.deleteMany({}),
      Pooja.deleteMany({}),
      Employee.deleteMany({}),
      Receipt.deleteMany({}),
      Payment.deleteMany({}),
      Ticket.deleteMany({}),
      Donation.deleteMany({}),
    ]);
    console.log('✅ All existing records and dummy data cleared.');

    // 2. Authoritative System Roles
    console.log('Injecting authoritative Roles...');
    const roles = await Role.insertMany([
      { name: 'Super Admin', description: 'Platform owner with full system access across all temples' },
      { name: 'Temple Admin', description: 'Temple head with full access to manage a specific temple, pricing, poojas, staff, and accountants' },
      { name: 'Accountant', description: 'Financial ledger, vouchers, closing audits, and accounting reports' },
      { name: 'Counter Staff', description: 'Counter POS operator for darshan, pooja, laddu, and donation receipts' },
      { name: 'Devotee', description: 'Mobile app customer who browses temples and books services online' },
    ]);

    const superAdminRole = roles.find((r) => r.name === 'Super Admin');
    const templeAdminRole = roles.find((r) => r.name === 'Temple Admin');
    console.log('✅ Standard Roles created.');

    // 3. Inject ONLY Super Admin as specified
    console.log('Injecting Super Admin account (tirthaadmin@gmail.com)...');
    const hashedPassword = await bcrypt.hash('Siddu@2228', 10);
    const superAdminUser = await User.create({
      firstName: 'Tirtha',
      lastName: 'SuperAdmin',
      email: 'tirthaadmin@gmail.com',
      phone: '9999999999',
      password: hashedPassword,
      role: superAdminRole._id,
      status: 'active',
      isEmailVerified: true,
    });
    console.log('✅ Super Admin created successfully:', superAdminUser.email);

    // 4. Initial System Counter sequence numbers
    await Counter.insertMany([
      { _id: 'receiptId', seq: 1000 },
      { _id: 'ticketId', seq: 1000 },
    ]);
    console.log('✅ Sequence counters initialized.');

    // 5. Initial Standard Subscription Plans
    const plans = await SubscriptionPlan.insertMany([
      {
        name: 'Standard Temple',
        code: 'STD-1',
        description: 'Standard plan for individual temples with POS & Mobile App access',
        monthlyPrice: 2999,
        yearlyPrice: 29990,
        features: ['Counter POS', 'Mobile App Listing', 'Devotee Bookings', 'Daily Reports'],
        status: 'Active',
      },
      {
        name: 'Enterprise Heritage',
        code: 'ENT-HERITAGE',
        description: 'Full multi-counter, ledger management, accountant audit, and white-label',
        monthlyPrice: 7999,
        yearlyPrice: 79990,
        features: ['Unlimited Counters', 'Accountant Module', 'Inventory Management', 'Custom Domain'],
        status: 'Active',
      },
    ]);
    console.log('✅ Subscription plans created.');

    // 6. Optional: Base active temple (without pre-set admin user so Super Admin provisions it from panel)
    const temple = await Temple.create({
      name: 'Sri Venkateswara Swamy Temple',
      domain: 'tirupati.tirtha.in',
      phone: '08772277777',
      email: 'contact@tirupati.org',
      address: {
        street: 'Tirumala Hills',
        city: 'Tirupati',
        state: 'Andhra Pradesh',
        country: 'India',
        zipCode: '517504',
      },
      timings: {
        openingTime: '04:00 AM',
        closingTime: '10:00 PM',
      },
      status: 'active',
      adminContact: {
        name: 'Temple Administrator',
        email: 'templeadmin@gmail.com',
        phone: '9876543210',
      },
    });

    // Also provision templeadmin@gmail.com with password Admin@123 as the initial Temple Admin for immediate testing
    const templeAdminPassword = await bcrypt.hash('Admin@123', 10);
    await User.create({
      firstName: 'Temple',
      lastName: 'Administrator',
      email: 'templeadmin@gmail.com',
      phone: '9876543210',
      password: templeAdminPassword,
      role: templeAdminRole._id,
      templeId: temple._id,
      status: 'active',
      isEmailVerified: true,
    });
    console.log('✅ Initial Temple & Temple Admin created (templeadmin@gmail.com / Admin@123).');

    // Attach trial subscription to the initial temple
    await Subscription.create({
      templeId: temple._id,
      planId: plans[0]._id,
      status: 'Active',
      paymentStatus: 'Paid',
      billingCycle: 'Monthly',
      amount: plans[0].monthlyPrice,
      startDate: new Date(),
      expiryDate: new Date(Date.now() + 365 * 86400000),
    });

    // Initial pricing tiers for the temple
    await TicketCategory.insertMany([
      { templeId: temple._id, name: 'Special Entry Darshan', price: 300, sectionName: 'Darshan', isActive: true },
      { templeId: temple._id, name: 'VIP Break Darshan', price: 500, sectionName: 'Darshan', isActive: true },
      { templeId: temple._id, name: 'General Entry', price: 50, sectionName: 'General Entry', isActive: true },
    ]);

    // Initial Laddus & Poojas
    await LadduProduct.insertMany([
      { templeId: temple._id, name: 'Big Laddu (Kalyanam)', price: 200, currentStock: 500, reorderLevel: 50 },
      { templeId: temple._id, name: 'Small Laddu (Regular)', price: 50, currentStock: 2500, reorderLevel: 200 },
    ]);

    await Pooja.insertMany([
      { templeId: temple._id, name: 'Suprabhata Seva', price: 120, category: 'Daily', status: 'active', description: 'Early morning sacred darshan' },
      { templeId: temple._id, name: 'Kalyanotsavam', price: 1000, category: 'Festival', status: 'active', description: 'Divine celestial wedding seva' },
    ]);

    console.log('\n🎉 DATABASE SEEDING COMPLETED SUCCESSFULLY!');
    console.log('========================================================');
    console.log('SUPER ADMIN CREDENTIALS:');
    console.log('  Email:    tirthaadmin@gmail.com');
    console.log('  Password: Siddu@2228');
    console.log('========================================================');
    console.log('TEMPLE ADMIN CREDENTIALS (DEMO TEMPLE):');
    console.log('  Email:    admin@temple.com');
    console.log('  Password: Admin@123');
    console.log('========================================================');

    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding error:', err);
    process.exit(1);
  }
};

seedCleanDatabase();
