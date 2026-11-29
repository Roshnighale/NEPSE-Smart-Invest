/*
 * Platform announcement written by an administrator (e.g. "New lessons added",
 * "Dataset updated", "Maintenance on Saturday"). Only published ones are public.
 */
const mongoose = require('mongoose');

const TYPES = ['info', 'update', 'maintenance'];

const announcementSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Title is required'], trim: true, minlength: 3, maxlength: 150 },
    body: { type: String, required: [true, 'Message is required'], trim: true, minlength: 10, maxlength: 3000 },
    type: { type: String, enum: TYPES, default: 'info' },
    isPublished: { type: Boolean, default: false },
    publishedAt: { type: Date, default: null }, // set the first time it is published
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

announcementSchema.index({ isPublished: 1, publishedAt: -1 });

// Record when it first goes live.
announcementSchema.pre('save', function setPublishedAt() {
  if (this.isPublished && !this.publishedAt) this.publishedAt = new Date();
});

module.exports = mongoose.model('Announcement', announcementSchema);
module.exports.TYPES = TYPES;
