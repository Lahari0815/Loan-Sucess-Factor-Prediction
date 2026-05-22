import mongoose from 'mongoose';

const decisionSchema = new mongoose.Schema(
  {
    classification: {
      type: String,
      enum: ['safe', 'risky']
    },
    eligible: Boolean,
    recommendation: {
      type: String,
      enum: ['approve', 'manual_review', 'decline']
    },
    riskLevel: {
      type: String,
      enum: ['low', 'medium', 'high']
    },
    score: Number,
    reasons: [String],
    rulePath: [String],
    metrics: {
      debtToIncome: Number,
      loanToAnnualIncome: Number,
      collateralCoverage: Number
    },
    evaluatedAt: Date
  },
  { _id: false }
);

const loanApplicationSchema = new mongoose.Schema(
  {
    borrower: {
      fullName: { type: String, required: true, trim: true },
      email: { type: String, required: true, trim: true, lowercase: true },
      phone: { type: String, required: true, trim: true },
      address: { type: String, required: true, trim: true }
    },
    financials: {
      employmentType: {
        type: String,
        required: true,
        enum: ['salaried', 'self-employed', 'business owner', 'contract']
      },
      employerName: { type: String, required: true, trim: true },
      monthlyIncome: { type: Number, required: true, min: 1 },
      existingMonthlyDebt: { type: Number, required: true, min: 0 },
      creditScore: { type: Number, required: true, min: 300, max: 900 },
      dependents: { type: Number, required: true, min: 0 },
      missedPaymentsLastYear: { type: Number, required: true, min: 0 },
      bankruptcyHistory: { type: Boolean, default: false }
    },
    loan: {
      amount: { type: Number, required: true, min: 1 },
      termMonths: { type: Number, required: true, min: 6, max: 360 },
      purpose: {
        type: String,
        required: true,
        enum: ['personal', 'home', 'vehicle', 'education', 'business', 'medical']
      },
      collateralValue: { type: Number, default: 0, min: 0 }
    },
    status: {
      type: String,
      enum: ['pending', 'reviewed'],
      default: 'pending'
    },
    decision: decisionSchema,
    acknowledgement: {
      message: {
        type: String,
        default: 'Your application was submitted successfully and is waiting for banker review.'
      },
      sentAt: Date
    }
  },
  { timestamps: true }
);

export default mongoose.model('LoanApplication', loanApplicationSchema);
