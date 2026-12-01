const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const Temple = require('../src/models/Temple');
const FunctionVenue = require('../src/models/FunctionVenue');

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/tirtha_db');
    console.log('Connected to MongoDB');

    let temple = await Temple.findOne();
    if (!temple) {
      temple = await Temple.create({
        name: 'Sri Venkateswara Swamy Temple',
        code: 'TIR-SVST',
        status: 'active',
        address: 'Tirumala Hills, Tirupati, AP',
      });
    }

    const count = await FunctionVenue.countDocuments({ templeId: temple._id });
    if (count === 0) {
      await FunctionVenue.create([
        {
          templeId: temple._id,
          name: 'Sri Venkateswara Kalyana Mandapam (Grand Hall)',
          description: 'Prestigious air-conditioned sacred marriage and major function mandapam situated in the sacred temple courtyard with complete stage, audio, and dining infrastructure.',
          venueType: 'Kalyana Mandapam',
          supportedEvents: ['Marriage', 'Birthday / Ayushya Homam', 'Upanayanam', 'Shastipoorthi', 'Seemantham', 'General Function'],
          seatingCapacity: 500,
          floatingCapacity: 800,
          diningCapacity: 200,
          hasAirConditioning: true,
          hasKitchenFacility: true,
          hasDiningHall: true,
          hasPriestRooms: true,
          inclusions: [
            'Grand Stage Decoration Backdrop & Mandapam Pillar Setup',
            '500 Premium Banquet Chairs with Gold Satin Covers',
            'Fully Air-Conditioned Main Kalyana Mandapam Hall',
            'Separate Traditional Dining Hall (200 Seating at a time)',
            'Full Kitchen Facility with Traditional Brass & Steel Vessels',
            '2 Furnished AC Green Rooms for Bride and Groom with En-suite Bathrooms',
            '24/7 Heavy-Duty Generator Power Backup',
            'Temple Archaka coordination & ritual space assistance',
            'Post-event thorough sanitization and cleaning team',
          ],
          rulesAndGuidelines: [
            'Strictly pure vegetarian Satvik temple prasadam food only.',
            'Strictly prohibited: alcohol, smoking, or any non-satvik substances inside the temple perimeter.',
            'Classical / Devotional sound systems allowed up to 10:00 PM strictly.',
            'Minimum 20% advance payment required to lock and confirm the reservation.',
            'Refundable caution deposit is released within 24 hours of peaceful event completion.',
          ],
          totalPricePerDay: 25000,
          advanceAmountRequired: 5000,
          cautionDeposit: 5000,
          cleaningFee: 1500,
          allowedSlots: [
            { slotId: 'full_day', label: 'Full Day (24 Hrs: 06:00 AM - Next Day 06:00 AM)', timings: '06:00 AM - 06:00 AM', rateMultiplier: 1.0 },
            { slotId: 'morning', label: 'Morning Muhurtham Slot (06:00 AM - 02:00 PM)', timings: '06:00 AM - 02:00 PM', rateMultiplier: 0.6 },
            { slotId: 'evening', label: 'Evening Reception Slot (03:00 PM - 10:30 PM)', timings: '03:00 PM - 10:30 PM', rateMultiplier: 0.6 },
          ],
          images: [
            { url: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1200&q=80', caption: 'Grand Mandapam Stage & Seating', isCover: true },
            { url: 'https://images.unsplash.com/photo-1544077960-604201fe74bc?auto=format&fit=crop&w=1200&q=80', caption: 'Dining Hall with Sitting Rows', isCover: false },
            { url: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=1200&q=80', caption: 'Traditional Floral Stage Backdrop', isCover: false },
          ],
          isActive: true,
        },
        {
          templeId: temple._id,
          name: 'Sannidhi Mini Function Hall & Pravachana Mandapam',
          description: 'Serene air-conditioned hall ideal for intimate sacred ceremonies such as 1st Birthday / Ayushya Homam, Upanayanam, Satyanarayana Swamy Vratam, and family celebrations.',
          venueType: 'Mini Hall',
          supportedEvents: ['Birthday / Ayushya Homam', 'Upanayanam', 'Shastipoorthi', 'Seemantham', 'General Function'],
          seatingCapacity: 150,
          floatingCapacity: 250,
          diningCapacity: 80,
          hasAirConditioning: true,
          hasKitchenFacility: false,
          hasDiningHall: true,
          hasPriestRooms: false,
          inclusions: [
            'Traditional Wooden Peetham & Homam / Pooja Platform',
            '150 Cushioned Chairs',
            'Full Air-Conditioning & High-Definition Sound System',
            'Attached Buffet & Traditional Dining Area',
            'Dedicated Priest assistance for Homam & Sankalpam',
            'Full Power Backup & Cleaning Team',
          ],
          rulesAndGuidelines: [
            'Strictly vegetarian food and satvik sweets only.',
            'Homam smoke exhaust fans must remain switched on during rituals.',
            'Quiet hours observed after 09:30 PM.',
            'Advance payment mandatory to confirm date.',
          ],
          totalPricePerDay: 10000,
          advanceAmountRequired: 2500,
          cautionDeposit: 2000,
          cleaningFee: 800,
          allowedSlots: [
            { slotId: 'full_day', label: 'Full Day (07:00 AM - 09:00 PM)', timings: '07:00 AM - 09:00 PM', rateMultiplier: 1.0 },
            { slotId: 'morning', label: 'Morning Ritual Slot (07:00 AM - 01:00 PM)', timings: '07:00 AM - 01:00 PM', rateMultiplier: 0.6 },
            { slotId: 'evening', label: 'Evening Function Slot (03:30 PM - 09:30 PM)', timings: '03:30 PM - 09:30 PM', rateMultiplier: 0.6 },
          ],
          images: [
            { url: 'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=1200&q=80', caption: 'Sannidhi Mini Hall Interior', isCover: true },
            { url: 'https://images.unsplash.com/photo-1520854221256-17451cc331bf?auto=format&fit=crop&w=1200&q=80', caption: 'Pooja Stage & Seating', isCover: false },
          ],
          isActive: true,
        }
      ]);
      console.log('Seeded 2 default function venues successfully.');
    } else {
      console.log(`Found ${count} existing venues. Skipping seed.`);
    }

    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
};

seed();
