import express from 'express';
import fs from 'fs';
import path from 'path';

const router = express.Router();
const FILE_PATH = path.resolve('./blockedRanges.json');

// Load blocked ranges from file at startup
let blockedRanges = [];
try {
  const data = fs.readFileSync(FILE_PATH, 'utf-8');
  blockedRanges = JSON.parse(data);
  console.log('Loaded blockedRanges:', blockedRanges);
} catch (err) {
  console.log('No existing blockedRanges file, starting fresh.');
  blockedRanges = [];
}

// Save blocked ranges to file helper
function saveBlockedRanges() {
  fs.writeFileSync(FILE_PATH, JSON.stringify(blockedRanges, null, 2));
  console.log('BlockedRanges saved to file');
}

// Webhook endpoint for PayMongo notifications
router.post('/webhook', express.json(), (req, res) => {
  const event = req.body;

  console.log('Webhook received:', JSON.stringify(event, null, 2));

  if (event.data?.attributes?.type === 'checkout_session.payment.paid') {
    const metadata =
      event.data.attributes.metadata ||
      event.data.attributes.data?.attributes?.metadata ||
      {};

    const start = metadata.startDate;
    const end = metadata.endDate;

    if (start && end) {
      blockedRanges.push({ start, end });
      console.log('✅ Blocked ranges updated:', blockedRanges); 
      saveBlockedRanges(); // Save to file after update
    } else {
      console.warn('⚠️ No start/end date found in metadata');
    }
  }

  res.status(200).json({ received: true });
});

// Route to expose blocked dates to your frontend
router.get('/blocked-dates', (req, res) => {
  res.json(blockedRanges);
});

export default router;
