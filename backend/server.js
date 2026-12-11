const path = require('path');
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const nodemailer = require('nodemailer');

require('dotenv').config({ path: path.join(__dirname, '.env') });

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const RECEIVER_EMAIL = process.env.CONTACT_RECEIVER_EMAIL || 'samiksharavankole@gmail.com';

const DEFAULT_ORIGINS = [
  `http://localhost:${PORT}`,
  `http://127.0.0.1:${PORT}`,
  'http://localhost:5500',
  'http://127.0.0.1:5500',
  'http://localhost:8080',
  'http://127.0.0.1:8080',
];

const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean)
  : DEFAULT_ORIGINS;

app.set('trust proxy', 1);

app.use(
  cors({
    origin(origin, callback) {
      // Allow same-origin requests (no Origin header) and allowlisted origins
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS policy'));
    },
    methods: ['GET', 'POST'],
  })
);

app.use(express.json({ limit: '32kb' }));

// Prevent static exposure of backend files, environment config, or git metadata
app.use((req, res, next) => {
  const normalized = req.path.toLowerCase();
  if (
    normalized.startsWith('/backend') ||
    normalized.startsWith('/.env') ||
    normalized.startsWith('/.git') ||
    normalized.includes('node_modules')
  ) {
    return res.status(404).json({ error: 'Not found' });
  }
  return next();
});

const contactRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    code: 'RATE_LIMITED',
    message: 'Too many contact requests from this IP. Please wait 15 minutes and try again.',
  },
});

function isSmtpConfigured() {
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();
  if (!user || !pass) return false;
  if (user.includes('your-gmail-address') || pass.includes('your-16-char')) return false;
  return true;
}

function stripHeaderControlChars(value) {
  return String(value || '')
    .replace(/[\r\n\t\0]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizeMessageBody(value) {
  return String(value || '')
    .replace(/\0/g, '')
    .replace(/\r\n/g, '\n')
    .trim();
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function validateContactPayload(body) {
  const errors = {};

  if (!body || typeof body !== 'object') {
    return { valid: false, errors: { form: 'Invalid request body.' } };
  }

  // Honeypot spam trap
  if (typeof body.website === 'string' && body.website.trim().length > 0) {
    return { valid: false, isSpam: true, errors: { form: 'Spam validation failed.' } };
  }

  const fullName = stripHeaderControlChars(body.fullName);
  const email = stripHeaderControlChars(body.email);
  const subject = stripHeaderControlChars(body.subject);
  const message = sanitizeMessageBody(body.message);

  if (!fullName || fullName.length < 2) {
    errors.fullName = 'Full name must be at least 2 characters.';
  } else if (fullName.length > 100) {
    errors.fullName = 'Full name must be 100 characters or fewer.';
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!email || !emailRegex.test(email) || email.length > 150) {
    errors.email = 'Please provide a valid email address.';
  }

  if (!subject || subject.length < 3) {
    errors.subject = 'Subject must be at least 3 characters.';
  } else if (subject.length > 150) {
    errors.subject = 'Subject must be 150 characters or fewer.';
  }

  if (!message || message.length < 10) {
    errors.message = 'Message must be at least 10 characters.';
  } else if (message.length > 3000) {
    errors.message = 'Message must be 3000 characters or fewer.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    isSpam: false,
    errors,
    data: { fullName, email, subject, message },
  };
}

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    smtpConfigured: isSmtpConfigured(),
  });
});

app.post('/api/contact', contactRateLimiter, async (req, res) => {
  const validation = validateContactPayload(req.body);

  if (!validation.valid) {
    return res.status(400).json({
      success: false,
      code: validation.isSpam ? 'SPAM_DETECTED' : 'VALIDATION_ERROR',
      message: validation.isSpam
        ? 'Submission rejected by spam protection.'
        : 'Please fix the highlighted validation errors.',
      errors: validation.errors,
    });
  }

  if (!isSmtpConfigured()) {
    return res.status(503).json({
      success: false,
      code: 'SMTP_NOT_CONFIGURED',
      message:
        'Gmail SMTP credentials are not configured yet on the backend server. Configure SMTP_USER and SMTP_PASS (Gmail App Password) in backend/.env to enable live email delivery.',
    });
  }

  const { fullName, email, subject, message } = validation.data;
  const smtpUser = process.env.SMTP_USER.trim();
  const smtpPass = process.env.SMTP_PASS.trim();

  try {
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    const submittedAt = new Date().toISOString();

    await transporter.sendMail({
      from: `"Portfolio Contact (${fullName})" <${smtpUser}>`,
      to: RECEIVER_EMAIL,
      replyTo: email,
      subject: `[Portfolio Contact] ${subject}`,
      text: [
        'New contact form submission from your portfolio website:',
        '',
        `Name: ${fullName}`,
        `Email: ${email}`,
        `Subject: ${subject}`,
        `Submitted At: ${submittedAt}`,
        '',
        'Message:',
        message,
      ].join('\n'),
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 640px; margin: 0 auto; color: #0a192f; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden;">
          <div style="background: #0a192f; color: #ffffff; padding: 20px 24px;">
            <h2 style="margin: 0; font-size: 18px;">New Portfolio Contact Message</h2>
          </div>
          <div style="padding: 24px;">
            <p style="margin: 0 0 10px;"><strong>From:</strong> ${escapeHtml(fullName)}</p>
            <p style="margin: 0 0 10px;"><strong>Email:</strong> ${escapeHtml(email)}</p>
            <p style="margin: 0 0 10px;"><strong>Subject:</strong> ${escapeHtml(subject)}</p>
            <p style="margin: 0 0 18px; color: #64748b; font-size: 13px;"><strong>Submitted:</strong> ${escapeHtml(submittedAt)}</p>
            <div style="background: #f8fafc; border-left: 4px solid #2563eb; padding: 16px; border-radius: 6px; white-space: pre-wrap; line-height: 1.6;">
              ${escapeHtml(message)}
            </div>
          </div>
        </div>
      `,
    });

    return res.status(200).json({
      success: true,
      message: 'Your message has been sent successfully! Thank you for reaching out.',
    });
  } catch (err) {
    console.error('[Contact Email Error]', err && err.message ? err.message : err);
    return res.status(500).json({
      success: false,
      code: 'MAIL_SEND_FAILED',
      message:
        'Unable to send your message through the mail server right now. Please try again shortly or email samiksharavankole@gmail.com directly.',
    });
  }
});

// Serve static portfolio files from project root
app.use(express.static(path.join(__dirname, '..')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'index.html'));
});

app.use((err, req, res, next) => {
  if (err && err.message && err.message.includes('CORS')) {
    return res.status(403).json({
      success: false,
      message: 'Cross-origin request blocked by server CORS policy.',
    });
  }
  return next(err);
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Portfolio server running at http://localhost:${PORT}`);
    console.log(`SMTP configured: ${isSmtpConfigured()}`);
  });
}

module.exports = app;

