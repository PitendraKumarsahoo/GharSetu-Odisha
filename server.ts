import express, { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth, DecodedIdToken } from 'firebase-admin/auth';
import firebaseConfig from './firebase-applet-config.json';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = process.cwd();
const UPLOADS_ROOT = path.resolve(ROOT_DIR, 'uploads');
const PHOTOS_DIR = path.resolve(UPLOADS_ROOT, 'photos');
const VIDEOS_DIR = path.resolve(UPLOADS_ROOT, 'videos');
const DOCS_DIR = path.resolve(UPLOADS_ROOT, 'docs');

for (const dir of [UPLOADS_ROOT, PHOTOS_DIR, VIDEOS_DIR, DOCS_DIR]) {
  fs.mkdirSync(dir, { recursive: true });
}

if (!getApps().length && firebaseConfig.projectId && firebaseConfig.projectId !== 'remixed-project-id') {
  initializeApp({
    projectId: firebaseConfig.projectId,
  });
}

const adminAuth = getApps().length ? getAuth() : null;
const SESSION_HMAC_SECRET = process.env.AUTH_SECRET || crypto.randomBytes(32).toString('hex');

interface AuthedRequest extends Request {
  authUser?: DecodedIdToken;
}

// Simple in-memory sliding-window rate limiter
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= maxRequests) {
    return false;
  }
  bucket.count += 1;
  return true;
}

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || 'unknown';
}

async function requireFirebaseAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!adminAuth) {
    return res.status(503).json({ error: 'Authentication service is not configured.' });
  }
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Please sign in to perform this action.' });
  }
  const token = authHeader.slice('Bearer '.length).trim();
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.authUser = decoded;
    next();
  } catch {
    return res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
  }
}

// Magic byte validators
function detectImageType(buf: Buffer): 'webp' | 'jpeg' | 'png' | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpeg';
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'png';
  }
  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

function detectVideoType(buf: Buffer): 'mp4' | 'webm' | null {
  if (buf.length < 12) return null;
  if (buf.subarray(4, 8).toString('ascii') === 'ftyp') return 'mp4';
  if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) return 'webm';
  return null;
}

function safeResolveInDir(baseDir: string, filename: string): string {
  const safeName = path.basename(filename).replace(/[^a-zA-Z0-9._-]/g, '');
  const resolved = path.resolve(baseDir, safeName);
  if (!resolved.startsWith(baseDir + path.sep)) {
    throw new Error('Invalid file path');
  }
  return resolved;
}

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 6 * 1024 * 1024, // 6 MB per variant
    files: 3, // thumb, medium, large
  },
});

const videoUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 15 * 1024 * 1024, // 15 MB
    files: 1,
  },
});

// OTP verification store (in-memory with short TTL)
interface OtpRecord {
  hash: string;
  expiresAt: number;
  attempts: number;
  uid: string;
}
const otpStore = new Map<string, OtpRecord>();

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Basic security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Public runtime configuration (no secrets)
  app.get('/api/config/public', (_req, res) => {
    res.json({
      supportEmail: process.env.SUPPORT_EMAIL || '',
      supportPhone: process.env.SUPPORT_PHONE || '',
      smsConfigured: Boolean(process.env.SMS_PROVIDER_URL),
    });
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Upload optimized property photo variants (thumb, medium, large)
  app.post(
    '/api/uploads/photo',
    requireFirebaseAuth,
    imageUpload.fields([
      { name: 'thumb', maxCount: 1 },
      { name: 'medium', maxCount: 1 },
      { name: 'large', maxCount: 1 },
    ]),
    (req: AuthedRequest, res: Response) => {
      const uid = req.authUser!.uid;
      if (!checkRateLimit(`photo:${uid}`, 60, 10 * 60 * 1000)) {
        return res.status(429).json({ error: 'Too many photo uploads. Please wait a few minutes.' });
      }

      const files = req.files as Record<string, Express.Multer.File[]> | undefined;
      if (!files || !files.large?.[0]) {
        return res.status(400).json({ error: 'Please select a valid image file.' });
      }

      const largeFile = files.large[0];
      const mediumFile = files.medium?.[0] || largeFile;
      const thumbFile = files.thumb?.[0] || mediumFile;

      const variants: Array<{ key: 'thumb' | 'medium' | 'large'; file: Express.Multer.File }> = [
        { key: 'thumb', file: thumbFile },
        { key: 'medium', file: mediumFile },
        { key: 'large', file: largeFile },
      ];

      const batchId = crypto.randomUUID();
      const urls: Record<string, string> = {};

      try {
        for (const variant of variants) {
          const detected = detectImageType(variant.file.buffer);
          if (!detected) {
            return res.status(400).json({ error: 'Unsupported or invalid image format. Use JPG, PNG, or WebP.' });
          }
          const filename = `${batchId}-${variant.key}.${detected}`;
          const targetPath = safeResolveInDir(PHOTOS_DIR, filename);
          fs.writeFileSync(targetPath, variant.file.buffer);
          urls[`${variant.key}Url`] = `/uploads/photos/${filename}`;
        }

        return res.status(201).json(urls);
      } catch (err) {
        console.error('Photo upload storage failed:', err);
        return res.status(500).json({ error: 'Unable to save photo right now. Please try again.' });
      }
    }
  );

  // Upload optional short property video
  app.post(
    '/api/uploads/video',
    requireFirebaseAuth,
    videoUpload.single('video'),
    (req: AuthedRequest, res: Response) => {
      const uid = req.authUser!.uid;
      if (!checkRateLimit(`video:${uid}`, 10, 10 * 60 * 1000)) {
        return res.status(429).json({ error: 'Too many video uploads. Please wait before trying again.' });
      }
      const file = req.file;
      if (!file) {
        return res.status(400).json({ error: 'No video file uploaded.' });
      }
      const detected = detectVideoType(file.buffer);
      if (!detected) {
        return res.status(400).json({ error: 'Unsupported video format. Please upload MP4 or WebM (max 15 MB).' });
      }
      try {
        const filename = `${crypto.randomUUID()}.${detected}`;
        const targetPath = safeResolveInDir(VIDEOS_DIR, filename);
        fs.writeFileSync(targetPath, file.buffer);
        return res.status(201).json({ videoUrl: `/uploads/videos/${filename}` });
      } catch (err) {
        console.error('Video upload storage failed:', err);
        return res.status(500).json({ error: 'Unable to save video right now.' });
      }
    }
  );

  // Upload private owner verification document (never served publicly without care)
  app.post(
    '/api/uploads/verification-doc',
    requireFirebaseAuth,
    imageUpload.single('document'),
    (req: AuthedRequest, res: Response) => {
      const uid = req.authUser!.uid;
      if (!checkRateLimit(`doc:${uid}`, 10, 10 * 60 * 1000)) {
        return res.status(429).json({ error: 'Too many document upload attempts.' });
      }
      const file = req.file;
      if (!file) {
        return res.status(400).json({ error: 'Please upload a valid document image.' });
      }
      const detected = detectImageType(file.buffer);
      if (!detected) {
        return res.status(400).json({ error: 'Verification document must be a JPG, PNG, or WebP image.' });
      }
      try {
        const filename = `${crypto.randomUUID()}.${detected}`;
        const targetPath = safeResolveInDir(DOCS_DIR, filename);
        const metaPath = safeResolveInDir(DOCS_DIR, `${filename}.meta.json`);
        fs.writeFileSync(targetPath, file.buffer);
        fs.writeFileSync(metaPath, JSON.stringify({ ownerUid: uid }));
        return res.status(201).json({ documentUrl: `/api/verification-doc/${filename}` });
      } catch (err) {
        console.error('Verification doc upload failed:', err);
        return res.status(500).json({ error: 'Unable to store verification document.' });
      }
    }
  );

  // Serve verification documents only to the uploading owner or authorized admin
  app.get('/api/verification-doc/:filename', requireFirebaseAuth, (req: AuthedRequest, res: Response) => {
    try {
      const cleanName = path.basename(req.params.filename);
      if (cleanName.endsWith('.meta.json')) {
        return res.status(403).json({ error: 'Access denied.' });
      }
      const targetPath = safeResolveInDir(DOCS_DIR, cleanName);
      if (!fs.existsSync(targetPath)) {
        return res.status(404).json({ error: 'Document not found.' });
      }
      const metaPath = safeResolveInDir(DOCS_DIR, `${cleanName}.meta.json`);
      const requesterUid = req.authUser!.uid;
      const isBootstrapAdmin =
        Boolean(req.authUser!.email_verified) &&
        req.authUser!.email?.toLowerCase() === 'sahoopitendrakumar@gmail.com';

      if (fs.existsSync(metaPath)) {
        const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8')) as { ownerUid?: string };
        if (meta.ownerUid !== requesterUid && !isBootstrapAdmin) {
          return res.status(403).json({ error: 'You do not have permission to access this document.' });
        }
      } else if (!isBootstrapAdmin) {
        return res.status(403).json({ error: 'You do not have permission to access this document.' });
      }

      res.setHeader('Cache-Control', 'private, no-store');
      return res.sendFile(targetPath);
    } catch {
      return res.status(400).json({ error: 'Invalid document request.' });
    }
  });

  // Provider-independent Mobile OTP request & verification
  app.post('/api/otp/request', requireFirebaseAuth, async (req: AuthedRequest, res: Response) => {
    const uid = req.authUser!.uid;
    const ip = getClientIp(req);
    if (!checkRateLimit(`otp_req:${uid}:${ip}`, 5, 10 * 60 * 1000)) {
      return res.status(429).json({ error: 'Too many OTP requests. Please try again in 10 minutes.' });
    }

    const rawPhone = typeof req.body?.mobile === 'string' ? req.body.mobile.replace(/\s+/g, '') : '';
    const normalized = rawPhone.startsWith('+91') ? rawPhone.slice(3) : rawPhone.replace(/^0/, '');
    if (!/^[6-9]\d{9}$/.test(normalized)) {
      return res.status(400).json({ error: 'Enter a valid 10-digit Indian mobile number.' });
    }

    const code = String(crypto.randomInt(100000, 999999));
    const hash = crypto
      .createHmac('sha256', SESSION_HMAC_SECRET)
      .update(`${uid}:${normalized}:${code}`)
      .digest('hex');

    otpStore.set(`${uid}:${normalized}`, {
      hash,
      expiresAt: Date.now() + 5 * 60 * 1000,
      attempts: 0,
      uid,
    });

    const smsProviderUrl = process.env.SMS_PROVIDER_URL;
    if (smsProviderUrl) {
      try {
        const parsed = new URL(smsProviderUrl);
        if (parsed.protocol !== 'https:') {
          throw new Error('SMS provider must use HTTPS');
        }
        await fetch(smsProviderUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(process.env.SMS_PROVIDER_API_KEY
              ? { Authorization: `Bearer ${process.env.SMS_PROVIDER_API_KEY}` }
              : {}),
          },
          body: JSON.stringify({
            to: `+91${normalized}`,
            message: `Your GharSetu Odisha verification code is ${code}. Valid for 5 minutes.`,
          }),
        });
        return res.json({ sent: true, mode: 'sms' });
      } catch (err) {
        console.error('SMS gateway delivery failed:', err);
        return res.status(502).json({ error: 'Unable to dispatch SMS OTP. Please try again later.' });
      }
    }

    if (process.env.NODE_ENV === 'production') {
      return res.json({
        sent: false,
        smsConfigured: false,
        mode: 'optional_disabled',
        message: 'SMS gateway is not configured. Mobile OTP verification is optional.',
      });
    }

    // Controlled non-production development test mechanism
    console.info(`[DEV OTP] Mobile +91${normalized} verification code: ${code}`);
    return res.json({
      sent: true,
      smsConfigured: false,
      mode: 'development_preview',
      devCode: code,
    });
  });

  app.post('/api/otp/verify', requireFirebaseAuth, (req: AuthedRequest, res: Response) => {
    const uid = req.authUser!.uid;
    const rawPhone = typeof req.body?.mobile === 'string' ? req.body.mobile.replace(/\s+/g, '') : '';
    const normalized = rawPhone.startsWith('+91') ? rawPhone.slice(3) : rawPhone.replace(/^0/, '');
    const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';

    const key = `${uid}:${normalized}`;
    const record = otpStore.get(key);
    if (!record || record.expiresAt < Date.now()) {
      otpStore.delete(key);
      return res.status(400).json({ error: 'Verification code expired. Please request a new one.' });
    }
    if (record.attempts >= 5) {
      otpStore.delete(key);
      return res.status(429).json({ error: 'Maximum verification attempts exceeded. Request a new code.' });
    }

    const candidateHash = crypto
      .createHmac('sha256', SESSION_HMAC_SECRET)
      .update(`${uid}:${normalized}:${code}`)
      .digest('hex');

    if (!crypto.timingSafeEqual(Buffer.from(candidateHash), Buffer.from(record.hash))) {
      record.attempts += 1;
      return res.status(400).json({ error: 'Invalid verification code.' });
    }

    otpStore.delete(key);
    return res.json({ verified: true, mobile: `+91${normalized}` });
  });

  // Serve public uploaded photos & videos safely
  app.use(
    '/uploads',
    express.static(UPLOADS_ROOT, {
      fallthrough: false,
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      },
    })
  );

  // Error handler for upload route errors (e.g., Multer file size limits)
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ error: 'Uploaded file exceeds the maximum allowed size.' });
      }
      return res.status(400).json({ error: err.message });
    }
    if (err && typeof err === 'object' && 'status' in err && (err as { status: number }).status === 404) {
      return res.status(404).json({ error: 'File not found.' });
    }
    next(err);
  });

  // Vite dev middleware or static production build
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false, watch: null },
      appType: 'spa',
    });
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result) return next();
        const code = result.code.replace(
          /const transport = normalizeModuleRunnerTransport\([\s\S]*?\}\)\(\)\);/,
          'const transport = { async connect() {}, async disconnect() {}, async send() {}, async invoke() {} };'
        );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        return res.send(code);
      } catch {
        return next();
      }
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    const indexHtml = path.resolve(distDir, 'index.html');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(indexHtml);
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GharSetu Odisha server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start GharSetu Odisha server:', err);
  process.exit(1);
});
