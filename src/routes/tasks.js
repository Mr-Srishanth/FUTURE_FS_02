const express = require('express');
const mongoose = require('mongoose');
const { Task } = require('../models/Task');

const router = express.Router();

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

// GET /api/tasks - List tasks with optional search & completed filter
router.get('/', async (req, res, next) => {
  try {
    const { search, completed } = req.query;
    const filter = {};

    if (completed === 'true') filter.completed = true;
    if (completed === 'false') filter.completed = false;
    if (search && search.trim()) {
      filter.title = new RegExp(search.trim(), 'i');
    }

    const tasks = await Task.find(filter)
      .populate('lead', 'name company status')
      .sort({ completed: 1, createdAt: -1 })
      .lean();

    res.json(tasks);
  } catch (err) {
    next(err);
  }
});

// POST /api/tasks - Create a new task
router.post('/', async (req, res, next) => {
  try {
    const { title, priority, dueDate, lead } = req.body;
    const payload = {
      title,
      priority: priority || 'Medium',
      dueDate: dueDate || null,
      lead: lead && isValidObjectId(lead) ? lead : null
    };
    const task = await Task.create(payload);
    const populated = await Task.findById(task._id)
      .populate('lead', 'name company status')
      .lean();
    res.status(201).json(populated);
  } catch (err) {
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map((e) => e.message);
      return res.status(400).json({ error: messages.join('. ') });
    }
    next(err);
  }
});

// PATCH /api/tasks/:id - Toggle completion or update task
router.patch('/:id', async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid task ID format' });
    }
    const updates = {};
    if (typeof req.body.completed === 'boolean') updates.completed = req.body.completed;
    if (typeof req.body.title === 'string') updates.title = req.body.title;
    if (req.body.priority) updates.priority = req.body.priority;
    if (req.body.dueDate !== undefined) updates.dueDate = req.body.dueDate || null;

    const task = await Task.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true
    })
      .populate('lead', 'name company status')
      .lean();

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    res.json(task);
  } catch (err) {
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map((e) => e.message);
      return res.status(400).json({ error: messages.join('. ') });
    }
    next(err);
  }
});

// DELETE /api/tasks/:id - Delete a task
router.delete('/:id', async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid task ID format' });
    }
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    res.json({ message: 'Task deleted successfully', id: req.params.id });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
