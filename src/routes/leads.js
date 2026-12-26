const express = require('express');
const mongoose = require('mongoose');
const { Lead, LEAD_STATUSES, LEAD_SOURCES } = require('../models/Lead');

const router = express.Router();

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function formatValidationError(err) {
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return messages.join('. ');
  }
  return err.message || 'Validation failed';
}

// GET /api/leads/stats - Dashboard summary & statistics
router.get('/stats', async (req, res, next) => {
  try {
    const [total, statusCounts, sourceCounts, recentLeads] = await Promise.all([
      Lead.countDocuments(),
      Lead.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      Lead.aggregate([
        { $group: { _id: '$source', count: { $sum: 1 } } }
      ]),
      Lead.find().sort({ createdAt: -1 }).limit(5).lean()
    ]);

    const byStatus = {};
    for (const status of LEAD_STATUSES) {
      byStatus[status] = 0;
    }
    for (const item of statusCounts) {
      if (item._id) byStatus[item._id] = item.count;
    }

    const bySource = {};
    for (const source of LEAD_SOURCES) {
      bySource[source] = 0;
    }
    for (const item of sourceCounts) {
      if (item._id) bySource[item._id] = item.count;
    }

    res.json({
      total,
      byStatus,
      bySource,
      recentLeads
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/leads - List all leads with optional search/filter
router.get('/', async (req, res, next) => {
  try {
    const { status, source, search } = req.query;
    const filter = {};

    if (status && status !== 'All') {
      filter.status = status;
    }
    if (source && source !== 'All') {
      filter.source = source;
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { name: regex },
        { email: regex },
        { company: regex },
        { phone: regex }
      ];
    }

    const leads = await Lead.find(filter).sort({ createdAt: -1 }).lean();
    res.json(leads);
  } catch (err) {
    next(err);
  }
});

// GET /api/leads/:id - Get single lead details
router.get('/:id', async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid lead ID format' });
    }
    const lead = await Lead.findById(req.params.id).lean();
    if (!lead) {
      return res.status(404).json({ error: 'Lead not found' });
    }
    res.json(lead);
  } catch (err) {
    next(err);
  }
});

// POST /api/leads - Create a new lead
router.post('/', async (req, res, next) => {
  try {
    const { name, email, phone, company, status, source, notes } = req.body;
    const lead = await Lead.create({
      name,
      email,
      phone,
      company,
      status,
      source,
      notes
    });
    res.status(201).json(lead);
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: formatValidationError(err) });
    }
    next(err);
  }
});

// PUT /api/leads/:id - Update an existing lead
router.put('/:id', async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid lead ID format' });
    }

    const { name, email, phone, company, status, source, notes } = req.body;
    const lead = await Lead.findByIdAndUpdate(
      req.params.id,
      { name, email, phone, company, status, source, notes },
      { new: true, runValidators: true }
    );

    if (!lead) {
      return res.status(404).json({ error: 'Lead not found' });
    }
    res.json(lead);
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ error: formatValidationError(err) });
    }
    next(err);
  }
});

// DELETE /api/leads/:id - Delete a lead
router.delete('/:id', async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid lead ID format' });
    }
    const lead = await Lead.findByIdAndDelete(req.params.id);
    if (!lead) {
      return res.status(404).json({ error: 'Lead not found' });
    }
    res.json({ message: 'Lead deleted successfully', id: req.params.id });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
