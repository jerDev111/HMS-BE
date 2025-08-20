import dotenv from 'dotenv';
dotenv.config(); // Load environment variables from .env file
import express from 'express';
import cors from 'cors';
import fetch from 'node-fetch'; // Install this!
import webhookRouter from './webhook.js'; // Import the webhook router


const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use('/', webhookRouter);

// POST route to create checkout session
app.post('/create-checkout', async (req, res) => {
  const { TD, TG, TI, startDate, endDate } = req.body;

  if (TI <= 0) {
    return res.status(400).json({ message: 'Amount must be more than ₱0' });
  }

  const amountInCentavos = TI * 100;

  try {
    const response = await fetch('https://api.paymongo.com/v1/checkout_sessions', {
      method: 'POST',
      headers: {
        Authorization: 'Basic ' + Buffer.from(`${process.env.PAYMONGO_SECRET_KEY}:`).toString('base64'),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        data: {
          attributes: {
            send_email_receipt: false,
            show_description: true,
            description: `Booking: ${TD} nights, ${TG} guests`,
            line_items: [
              {
                currency: 'PHP',
                amount: amountInCentavos,
                name: 'Red residence',
                quantity: 1,
              },
            ],
            payment_method_types: ['card', 'gcash'],
            success_url: 'http://rt-s-stayko.web.app/HomePage',
            cancel_url: 'http://rt-s-stayko.web.app/failed',
            metadata:{startDate, endDate }
          }
        },
      }),
    });

    const data = await response.json();

 if (!response.ok) {
    console.error('PayMongo API Error:', data); // 👈 THIS shows the real error
    return res.status(500).json({ message: 'PayMongo error', details: data });
  }


    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to create checkout session' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});