import mongoose from 'mongoose';
import { Counter } from './Counter.js';

const ProgressUpdateSchema = new mongoose.Schema({
  status: {
    type: String,
    required: true,
    enum: [
      'Submitted',
      'Under Review',
      'Accepted',
      'In Progress',
      'Awaiting Citizen',
      'Resolved',
      'Disputed',
      'Escalated',
      'Closed'
    ]
  },
  message: {
    type: String,
    required: true
  },
  officer: {
    name: { type: String, default: 'Department Officer' },
    department: { type: String, default: 'Public Service Department' },
    role: { type: String, default: 'Grievance Redressal Officer' }
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  visibility: {
    type: String,
    enum: ['public', 'internal'],
    default: 'public'
  },
  media: [{
    type: String
  }]
});

const DetectedObjectSchema = new mongoose.Schema({
  label: { type: String, required: true },
  confidence: { type: Number, required: true },
  bbox: {
    type: [Number],
    default: [20, 25, 60, 50]
  }
}, { _id: false });

const ComplaintSchema = new mongoose.Schema({
  complaintId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  citizenId: {
    type: String,
    default: 'CITIZEN-DEMO-001',
    index: true
  },
  citizenDetails: {
    name: { type: String, default: 'Citizen' },
    email: { type: String, default: '' },
    phone: { type: String, default: '' }
  },
  description: {
    type: String,
    required: [true, 'Problem description is required']
  },
  generatedProblemStatement: {
    type: String,
    default: ''
  },
  // Alias for backward compatibility with existing code
  aiGeneratedDescription: {
    type: String,
    default: ''
  },
  translatedText: {
    type: String,
    default: ''
  },
  translatedAt: {
    type: Date,
    default: null
  },
  category: {
    type: String,
    required: [true, 'Problem category is required'],
    index: true
  },
  department: {
    id: { type: String, default: 'railway', index: true },
    code: { type: String, default: 'RLY' },
    name: { type: String, default: 'Railway Department' }
  },
  urgency: {
    type: String,
    enum: ['Low', 'Medium', 'High', 'Critical'],
    default: 'Medium',
    index: true
  },
  slaDueAt: {
    type: Date,
    default: null,
    index: true
  },
  slaWarningSent: {
    type: Boolean,
    default: false
  },
  parentComplaintId: {
    type: String,
    default: null,
    index: true
  },
  linkedChildIds: {
    type: [String],
    default: []
  },
  pendingTransfer: {
    status: {
      type: String,
      enum: ['NONE', 'PENDING', 'APPROVED', 'REJECTED'],
      default: 'NONE'
    },
    fromDepartment: {
      id: String,
      code: String,
      name: String
    },
    toDepartment: {
      id: String,
      code: String,
      name: String
    },
    reason: { type: String, default: '' },
    requestedBy: {
      id: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      name: String,
      email: String,
      designation: String
    },
    requestedAt: Date,
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedByName: String,
    reviewedAt: Date,
    adminNotes: String
  },
  location: {
    address: { type: String, default: 'Public Premises' },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    geo: {
      type: {
        type: String,
        enum: ['Point']
      },
      coordinates: {
        type: [Number]
      }
    }
  },
  attachments: {
    images: [{ type: String }],
    videos: [{ type: String }],
    audio: [{ type: String }]
  },
  evidence: [{
    url: { type: String },
    type: { type: String, default: 'image' },
    caption: { type: String, default: '' }
  }],
  aiAnalysis: {
    detectedObjects: [DetectedObjectSchema],
    confidence: { type: Number, default: 0.92 },
    predictedCategory: { type: String },
    predictedUrgency: { type: String },
    summary: { type: String },
    modelVersion: { type: String, default: 'JanSahayata-AI-Pipeline-v2.0' }
  },
  status: {
    type: String,
    enum: [
      'Submitted',
      'Under Review',
      'Accepted',
      'In Progress',
      'Awaiting Citizen',
      'Resolved',
      'Disputed',
      'Escalated',
      'Closed'
    ],
    default: 'Submitted',
    index: true
  },
  assignedEmployee: {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    name: { type: String, default: '' },
    employeeId: { type: String, default: '' },
    designation: { type: String, default: '' },
    department: { type: String, default: '' }
  },
  investigationNotes: {
    type: String,
    default: ''
  },
  infoRequest: {
    message: { type: String, default: '' },
    requestedAt: { type: Date, default: null },
    requestedBy: { type: String, default: '' },
    respondedAt: { type: Date, default: null },
    response: { type: String, default: '' },
    attachments: [{ type: String }]
  },
  progressUpdates: [ProgressUpdateSchema],
  dispute: {
    isDisputed: { type: Boolean, default: false },
    reason: { type: String, default: '' },
    media: [{ type: String }],
    createdAt: { type: Date, default: null }
  },
  escalation: {
    isEscalated: { type: Boolean, default: false },
    escalatedAt: { type: Date, default: null },
    escalationReason: { type: String, default: '' },
    previousStatus: { type: String, default: '' },
    escalatedTo: { type: String, default: 'Divisional Grievance Cell' }
  },
  resolution: {
    notes: { type: String, default: '' },
    resolvedAt: { type: Date, default: null },
    officer: { type: String, default: '' },
    media: [{ type: String }]
  },
  proofVerification: {
    distanceMeters: { type: Number, default: null },
    withinRange: { type: Boolean, default: false },
    checkedAt: { type: Date, default: null }
  },
  verification: {
    isVerified: { type: Boolean, default: false },
    verifiedAt: { type: Date, default: null },
    feedback: { type: String, default: '' },
    rating: { type: Number, min: 1, max: 5, default: null }
  },
  followUpCheck: {
    sentAt: { type: Date, default: null },
    tokenHash: { type: String, default: null },
    tokenExpiresAt: { type: Date, default: null },
    response: { type: String, enum: [null, 'still_fixed', 'came_back'], default: null },
    respondedAt: { type: Date, default: null }
  },
  supportCount: {
    type: Number,
    default: 0
  },
  supporters: [{
    type: String
  }]
}, {
  timestamps: true
});

// SLA duration in hours by urgency
export const SLA_HOURS_BY_URGENCY = {
  Critical: 24,
  High: 72,
  Medium: 168,
  Low: 360
};

export const computeSlaDueAt = (urgency = 'Medium', baseDate = new Date()) => {
  const hours = SLA_HOURS_BY_URGENCY[urgency] || SLA_HOURS_BY_URGENCY.Medium;
  const startMs = new Date(baseDate).getTime();
  return new Date(startMs + hours * 60 * 60 * 1000);
};

ComplaintSchema.index({ 'location.geo': '2dsphere' }, { sparse: true });

ComplaintSchema.pre('save', function (next) {
  if (this.isNew && !this.slaDueAt) {
    this.slaDueAt = computeSlaDueAt(this.urgency, this.createdAt || new Date());
  }
  const lat = Number(this.location?.latitude);
  const lng = Number(this.location?.longitude);
  if (
    this.location?.latitude != null &&
    this.location?.longitude != null &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  ) {
    this.location.geo = {
      type: 'Point',
      coordinates: [lng, lat]
    };
  } else if (this.location) {
    this.location.geo = undefined;
  }
  next();
});

// Helper static to generate formatted dynamic complaint ID atomically (e.g. JNS-2026-000001)
ComplaintSchema.statics.generateComplaintId = async function (deptCode = 'JNS') {
  const currentYear = new Date().getFullYear();
  const prefix = deptCode || 'JNS';
  const counterKey = `complaint:${prefix}:${currentYear}`;

  const latest = await this.findOne({
    complaintId: new RegExp(`^${prefix}-${currentYear}-\\d+$`)
  })
    .sort({ complaintId: -1 })
    .select('complaintId')
    .lean();

  const maxExisting = latest?.complaintId
    ? parseInt(latest.complaintId.split('-').pop(), 10) || 0
    : 0;

  if (maxExisting > 0) {
    await Counter.findOneAndUpdate(
      { _id: counterKey },
      { $max: { seq: maxExisting } },
      { upsert: true }
    );
  }

  const counter = await Counter.findOneAndUpdate(
    { _id: counterKey },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  const seq = String(counter.seq).padStart(6, '0');
  return `${prefix}-${currentYear}-${seq}`;
};

export const Complaint = mongoose.model('Complaint', ComplaintSchema);
