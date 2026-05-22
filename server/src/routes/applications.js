import express from 'express';
import LoanApplication from '../models/LoanApplication.js';
import { buildAcknowledgement, evaluateLoanApplication } from '../services/decisionTree.js';

const router = express.Router();

function handleError(response, error) {
  if (error.name === 'ValidationError') {
    return response.status(400).json({ message: error.message });
  }

  console.error(error);
  return response.status(500).json({ message: 'Server error' });
}

router.post('/', async (request, response) => {
  try {
    const application = await LoanApplication.create(request.body);
    response.status(201).json(application);
  } catch (error) {
    handleError(response, error);
  }
});

router.get('/', async (request, response) => {
  try {
    const filter = request.query.status ? { status: request.query.status } : {};
    const applications = await LoanApplication.find(filter).sort({ createdAt: -1 });
    response.json(applications);
  } catch (error) {
    handleError(response, error);
  }
});

router.get('/:id', async (request, response) => {
  try {
    const application = await LoanApplication.findById(request.params.id);

    if (!application) {
      return response.status(404).json({ message: 'Application not found' });
    }

    return response.json(application);
  } catch (error) {
    return handleError(response, error);
  }
});

router.post('/:id/check-eligibility', async (request, response) => {
  try {
    const application = await LoanApplication.findById(request.params.id);

    if (!application) {
      return response.status(404).json({ message: 'Application not found' });
    }

    application.decision = evaluateLoanApplication(application);
    application.status = 'reviewed';
    application.acknowledgement = {
      message: buildAcknowledgement(application),
      sentAt: new Date()
    };

    await application.save();

    return response.json(application);
  } catch (error) {
    return handleError(response, error);
  }
});

router.get('/:id/acknowledgement', async (request, response) => {
  try {
    const application = await LoanApplication.findById(request.params.id);

    if (!application) {
      return response.status(404).json({ message: 'Application not found' });
    }

    if (application.borrower.email !== String(request.query.email || '').toLowerCase()) {
      return response.status(403).json({ message: 'Email does not match this application' });
    }

    return response.json({
      applicationId: application._id,
      borrowerName: application.borrower.fullName,
      status: application.status,
      decision: application.decision,
      acknowledgement: application.acknowledgement
    });
  } catch (error) {
    return handleError(response, error);
  }
});

export default router;
