import mongoose from 'mongoose';

const DepartmentTemplateSchema = new mongoose.Schema(
  {
    departmentId: {
      type: String,
      required: true,
      index: true
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80
    },
    body: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000
    },
    tabType: {
      type: String,
      enum: ['update', 'resolve', 'internal'],
      default: 'update'
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    createdByName: {
      type: String,
      default: 'Officer'
    }
  },
  { timestamps: true }
);

export const DepartmentTemplate = mongoose.model('DepartmentTemplate', DepartmentTemplateSchema);
