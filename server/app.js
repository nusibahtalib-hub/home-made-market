require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const multer = require("multer");
const mailer = require("./mailer");

const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:3000";
const JWT_SECRET = process.env.JWT_SECRET;

/* Uploaded images live on disk and are served from /uploads */
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, "uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
/* The only image paths the database accepts (so nobody can store an outside URL) */
const IMAGE_PATH = /^\/uploads\/[a-f0-9]{32}\.(jpg|png|webp)$/;

if (!JWT_SECRET) {
  console.error("JWT_SECRET is missing. Add it to server/.env");
  process.exit(1);
}

/* Must match the English category names used in Home.js */
const CATEGORIES = [
  "Home cooking",
  "Desserts",
  "Handmade crafts",
  "Perfumes",
  "Skincare",
  "Home decor",
];

/* ---------- Model ---------- */
const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  price: { type: Number, min: 0 },
  description: { type: String, trim: true, maxlength: 300 },
  image: { type: String, match: IMAGE_PATH },
});

const businessSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    category: { type: String, required: true, enum: CATEGORIES },
    whatsapp: { type: String, required: true, match: /^\d{8,15}$/ },
    latitude: { type: Number, min: -90, max: 90 },
    longitude: { type: Number, min: -180, max: 180 },
    description: { type: String, trim: true, maxlength: 600 },
    products: [productSchema],
    image: { type: String, match: IMAGE_PATH },
    /* Password reset (only the hash of the token is stored) */
    resetTokenHash: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false },
    /* Seller login. Old shops without these fields simply cannot log in. */
    email: { type: String, lowercase: true, trim: true, unique: true, sparse: true, select: false },
    passwordHash: { type: String, select: false },
  },
  { timestamps: true }
);

const Business = mongoose.model("Business", businessSchema);

/* ---------- Helpers ---------- */
const hashToken = (t) => crypto.createHash("sha256").update(t).digest("hex");

const signToken = (business) =>
  jwt.sign({ id: business._id.toString() }, JWT_SECRET, { expiresIn: "7d" });

/* What the browser is allowed to see (never email or password hash) */
const publicShop = (b) => {
  const o = b.toObject ? b.toObject() : b;
  delete o.email;
  delete o.passwordHash;
  delete o.resetTokenHash;
  delete o.resetTokenExpires;
  return o;
};

function auth(req, res, next) {
  const token = (req.headers.authorization || "").split(" ")[1];
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: "Not authorized" });
  }
}

/* ---------- App ---------- */
const app = express();
app.use(cors({ origin: CLIENT_ORIGIN }));
app.use(express.json({ limit: "10kb" }));
app.use(
  "/uploads",
  express.static(UPLOAD_DIR, {
    maxAge: "7d",
    setHeaders: (res) => res.set("X-Content-Type-Options", "nosniff"),
  })
);

/* List businesses (newest first). Optional ?category=Desserts filter */
app.get("/api/businesses", async (req, res) => {
  try {
    const filter = {};
    if (req.query.category !== undefined) {
      if (!CATEGORIES.includes(req.query.category)) {
        return res.status(400).json({ error: "Unknown category" });
      }
      filter.category = req.query.category;
    }
    const businesses = await Business.find(filter).sort({ createdAt: -1 });
    res.json(businesses.map(publicShop));
  } catch (err) {
    res.status(500).json({ error: "Could not load businesses" });
  }
});

/* One shop page (public) */
app.get("/api/businesses/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: "Shop not found" });
    }
    const business = await Business.findById(req.params.id);
    if (!business) return res.status(404).json({ error: "Shop not found" });
    res.json(publicShop(business));
  } catch (err) {
    res.status(500).json({ error: "Could not load shop" });
  }
});

/* Create a business + seller account ("Open your shop" form) */
app.post("/api/businesses", async (req, res) => {
  try {
    const { name, category, whatsapp, latitude, longitude, email, password } = req.body;
    if (!email || !password || String(password).length < 8) {
      return res.status(400).json({ error: "Email and a password of at least 8 characters are required" });
    }
    const passwordHash = await bcrypt.hash(String(password), 10);
    const business = await Business.create({
      name,
      category,
      whatsapp,
      latitude,
      longitude,
      email,
      passwordHash,
    });
    res.status(201).json({ token: signToken(business), business: publicShop(business) });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: "This email is already registered" });
    }
    if (err.name === "ValidationError") {
      return res.status(400).json({ error: err.message });
    }
    res.status(500).json({ error: "Could not save business" });
  }
});

/* Seller login */
app.post("/api/sellers/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const business = await Business.findOne({
      email: String(email || "").toLowerCase().trim(),
    }).select("+email +passwordHash");
    const ok = business && (await bcrypt.compare(String(password || ""), business.passwordHash));
    if (!ok) return res.status(401).json({ error: "Wrong email or password" });
    res.json({ token: signToken(business), business: publicShop(business) });
  } catch (err) {
    res.status(500).json({ error: "Could not log in" });
  }
});

/* ---------- Password reset ---------- */
/* Always answers ok, so nobody can find out which emails are registered */
app.post("/api/sellers/forgot-password", async (req, res) => {
  try {
    const email = String(req.body.email || "").toLowerCase().trim();
    const business = email ? await Business.findOne({ email }) : null;
    if (business) {
      const token = crypto.randomBytes(32).toString("hex");
      business.resetTokenHash = hashToken(token);
      business.resetTokenExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
      await business.save();
      try {
        await mailer.sendResetEmail(email, `${CLIENT_ORIGIN}/seller/reset-password/${token}`);
      } catch (mailErr) {
        console.error("Could not send reset email:", mailErr.message);
      }
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Could not process the request" });
  }
});

app.post("/api/sellers/reset-password", async (req, res) => {
  try {
    const { token, password } = req.body;
    if (!password || String(password).length < 8) {
      return res.status(400).json({ error: "Password must be at least 8 characters", code: "weak_password" });
    }
    const business = token
      ? await Business.findOne({
          resetTokenHash: hashToken(String(token)),
          resetTokenExpires: { $gt: new Date() },
        })
      : null;
    if (!business) {
      return res.status(400).json({ error: "This reset link is invalid or has expired", code: "invalid_token" });
    }
    business.passwordHash = await bcrypt.hash(String(password), 10);
    business.resetTokenHash = undefined; // a link works only once
    business.resetTokenExpires = undefined;
    await business.save();
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Could not reset the password" });
  }
});

/* ---------- Image upload (logged-in sellers only) ---------- */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
});

/* Checks the real file contents, not the name or the type the browser claims */
function detectImageType(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") return "webp";
  return null;
}

app.post("/api/uploads", auth, (req, res) => {
  upload.single("image")(req, res, async (err) => {
    if (err) {
      const tooBig = err.code === "LIMIT_FILE_SIZE";
      return res.status(400).json({ error: tooBig ? "Image is larger than 2 MB" : "Upload failed" });
    }
    if (!req.file) return res.status(400).json({ error: "No image uploaded" });
    const ext = detectImageType(req.file.buffer);
    if (!ext) return res.status(400).json({ error: "Only JPG, PNG or WebP images are allowed" });
    try {
      const name = `${crypto.randomBytes(16).toString("hex")}.${ext}`;
      await fs.promises.writeFile(path.join(UPLOAD_DIR, name), req.file.buffer);
      res.status(201).json({ url: `/uploads/${name}` });
    } catch (e) {
      res.status(500).json({ error: "Could not save image" });
    }
  });
});

/* The logged-in seller edits ONLY their own shop */
app.put("/api/businesses/:id", auth, async (req, res) => {
  try {
    if (req.user.id !== req.params.id) {
      return res.status(403).json({ error: "You can only edit your own shop" });
    }
    /* Only these fields can be changed, and only the ones that were sent */
    const EDITABLE = ["name", "category", "whatsapp", "latitude", "longitude", "description", "image", "products"];
    const update = {};
    for (const key of EDITABLE) {
      if (req.body[key] !== undefined) update[key] = req.body[key];
    }
    const business = await Business.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    });
    if (!business) return res.status(404).json({ error: "Shop not found" });
    res.json(publicShop(business));
  } catch (err) {
    if (err.name === "ValidationError") {
      return res.status(400).json({ error: err.message });
    }
    res.status(500).json({ error: "Could not update shop" });
  }
});

module.exports = { app, Business };
