/*
 * Announcements: public reading of published items, and admin management.
 */
const Announcement = require('../models/Announcement');
const ApiError = require('../utils/ApiError');
const { logActivity } = require('../models/ActivityLog');

const toPublic = (a, { admin = false } = {}) => ({
  id: a._id.toString(),
  title: a.title,
  body: a.body,
  type: a.type,
  publishedAt: a.publishedAt,
  ...(admin && { isPublished: a.isPublished, createdAt: a.createdAt, updatedAt: a.updatedAt, author: a.author?.fullName || null }),
});

// GET /api/announcements?page=&limit=   (public — published only)
async function listPublished(req, res) {
  const limit = Math.min(Number(req.query.limit) || 10, 50);
  const page = Number(req.query.page) || 1;
  const filter = { isPublished: true };
  const [items, total] = await Promise.all([
    Announcement.find(filter).sort({ publishedAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Announcement.countDocuments(filter),
  ]);
  res.json({ success: true, total, page, pages: Math.max(1, Math.ceil(total / limit)), announcements: items.map((a) => toPublic(a)) });
}

// GET /api/admin/announcements   (admin — drafts included)
async function listAll(req, res) {
  const items = await Announcement.find().sort({ createdAt: -1 }).populate('author', 'fullName').lean();
  res.json({ success: true, announcements: items.map((a) => toPublic(a, { admin: true })) });
}

// POST /api/admin/announcements
async function create(req, res) {
  const { title, body, type, isPublished } = req.body;
  const a = await Announcement.create({ title, body, type, isPublished: Boolean(isPublished), author: req.user._id });
  logActivity(req, 'ADMIN_ANNOUNCEMENT_CREATE', req.user._id, a.title);
  res.status(201).json({ success: true, message: isPublished ? 'Announcement published' : 'Draft saved', announcement: toPublic(a, { admin: true }) });
}

// PUT /api/admin/announcements/:id
async function update(req, res) {
  const a = await Announcement.findById(req.params.id);
  if (!a) throw new ApiError(404, 'Announcement not found');
  const { title, body, type, isPublished } = req.body;
  Object.assign(a, { title, body, type, isPublished: Boolean(isPublished) });
  await a.save();
  logActivity(req, 'ADMIN_ANNOUNCEMENT_UPDATE', req.user._id, a.title);
  res.json({ success: true, message: 'Announcement updated', announcement: toPublic(a, { admin: true }) });
}

// DELETE /api/admin/announcements/:id
async function remove(req, res) {
  const a = await Announcement.findByIdAndDelete(req.params.id);
  if (!a) throw new ApiError(404, 'Announcement not found');
  logActivity(req, 'ADMIN_ANNOUNCEMENT_DELETE', req.user._id, a.title);
  res.json({ success: true, message: 'Announcement deleted' });
}

module.exports = { listPublished, listAll, create, update, remove };
