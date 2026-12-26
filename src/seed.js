require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const { Lead } = require('./models/Lead');
const { Task } = require('./models/Task');

const SAMPLE_LEADS = [
  {
    name: 'Alice Johnson',
    email: 'alice.johnson@acmecorp.com',
    phone: '+1 555-0101',
    company: 'Acme Corp',
    status: 'Qualified',
    source: 'Website',
    notes: 'Requested enterprise pricing and a product demo for Q1.'
  },
  {
    name: 'Marcus Chen',
    email: 'm.chen@novatech.io',
    phone: '+1 555-0148',
    company: 'NovaTech',
    status: 'New',
    source: 'Referral',
    notes: 'Referred by existing client. Interested in API integration.'
  },
  {
    name: 'Sofia Rodriguez',
    email: 'sofia@brightmedia.co',
    phone: '+1 555-0193',
    company: 'Bright Media',
    status: 'Contacted',
    source: 'Social Media',
    notes: 'Replied to LinkedIn outreach. Follow-up call scheduled for Thursday.'
  },
  {
    name: 'David Patel',
    email: 'dpatel@summitlogistics.com',
    phone: '+1 555-0177',
    company: 'Summit Logistics',
    status: 'Converted',
    source: 'Event',
    notes: 'Signed annual starter plan after SaaS Expo.'
  },
  {
    name: 'Emma Wilson',
    email: 'emma.wilson@greenleaf.org',
    phone: '+1 555-0124',
    company: 'GreenLeaf',
    status: 'Lost',
    source: 'Email Campaign',
    notes: 'Decided to postpone CRM adoption until next fiscal year.'
  },
  {
    name: 'Liam O\'Connor',
    email: 'liam@cloudscale.dev',
    phone: '+1 555-0165',
    company: 'CloudScale',
    status: 'New',
    source: 'Cold Call',
    notes: 'Asked for a one-page feature comparison.'
  }
];

async function seed() {
  try {
    await connectDB();
    await Promise.all([Lead.deleteMany({}), Task.deleteMany({})]);
    const insertedLeads = await Lead.insertMany(SAMPLE_LEADS);
    const sampleTasks = [
      {
        title: 'Send enterprise pricing deck to Alice Johnson',
        priority: 'High',
        completed: false,
        lead: insertedLeads[0]._id
      },
      {
        title: 'Schedule API discovery call with Marcus Chen',
        priority: 'Medium',
        completed: false,
        lead: insertedLeads[1]._id
      },
      {
        title: 'Follow up with Sofia Rodriguez on Thursday',
        priority: 'Medium',
        completed: false,
        lead: insertedLeads[2]._id
      },
      {
        title: 'Complete onboarding handoff for Summit Logistics',
        priority: 'Low',
        completed: true,
        lead: insertedLeads[3]._id
      }
    ];
    const insertedTasks = await Task.insertMany(sampleTasks);
    console.log(`Seeded ${insertedLeads.length} sample leads and ${insertedTasks.length} sample tasks into MongoDB.`);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
}

seed();
