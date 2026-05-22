import express from 'express';

const router = express.Router();

const users = [
  {
    role: 'admin',
    userId: process.env.ADMIN_USER_ID || 'admin',
    password: process.env.ADMIN_PASSWORD || 'admin123',
    displayName: 'Bank Admin'
  },
  {
    role: 'client',
    userId: process.env.CLIENT_USER_ID || 'client',
    password: process.env.CLIENT_PASSWORD || 'client123',
    displayName: 'Loan Client'
  }
];

router.post('/login', (request, response) => {
  const { role, userId, password } = request.body;

  const user = users.find(
    (candidate) =>
      candidate.role === role &&
      candidate.userId === String(userId || '').trim() &&
      candidate.password === String(password || '')
  );

  if (!user) {
    return response.status(401).json({ message: 'Invalid user ID, password, or role' });
  }

  return response.json({
    role: user.role,
    userId: user.userId,
    displayName: user.displayName
  });
});

export default router;
