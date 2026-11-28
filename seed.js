require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Student = require('./models/Student');
const connectDatabase = require('./config/db');

const sampleStudents = [
  {
    name: 'Aarav Sharma',
    email: 'aarav.sharma@example.com',
    age: 20,
    marks: 88,
    city: 'Pune',
    department: 'Computer Science'
  },
  {
    name: 'Diya Patel',
    email: 'diya.patel@example.com',
    age: 21,
    marks: 94,
    city: 'Mumbai',
    department: 'Information Technology'
  },
  {
    name: 'Kabir Verma',
    email: 'kabir.verma@example.com',
    age: 19,
    marks: 76,
    city: 'Pune',
    department: 'Computer Science'
  }
];

async function seed() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword) {
    throw new Error('SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD must be configured');
  }

  await connectDatabase();
  const existingAdmin = await User.exists({ email: adminEmail.toLowerCase() });
  if (!existingAdmin) {
    await User.create({
      email: adminEmail.toLowerCase(),
      password: adminPassword,
      role: 'admin'
    });
  }

  for (const student of sampleStudents) {
    await Student.updateOne(
      { email: student.email },
      { $setOnInsert: student },
      { upsert: true, runValidators: true }
    );
  }

  console.log('Admin and sample students are ready');
}

seed()
  .catch((error) => {
    console.error('Seeding failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
