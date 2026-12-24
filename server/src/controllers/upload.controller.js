import { randomUUID } from "node:crypto";
import multer from "multer";
import { createClient } from "@supabase/supabase-js";

const ALLOWED_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export const uploadMiddleware = (req, res, next) => {
  const handler = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      if (!ALLOWED_TYPES[file.mimetype]) {
        return cb(new Error("Only JPG, PNG, and WebP images are allowed"));
      }
      cb(null, true);
    },
  }).single("image");

  handler(req, res, (err) => {
    if (err) {
      return res.status(400).json({ message: err.message || "Invalid file upload" });
    }
    next();
  });
};

const getSupabaseAdmin = () => {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
};

export const uploadImage = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Image file is required" });
    }

    const supabase = getSupabaseAdmin();
    if (!supabase) {
      return res.status(503).json({
        message: "Image storage is not configured on the server",
      });
    }

    const ext = ALLOWED_TYPES[req.file.mimetype];
    const filePath = `${req.user.id}/${randomUUID()}.${ext}`;

    const { error } = await supabase.storage
      .from("messarea-images")
      .upload(filePath, req.file.buffer, {
        contentType: req.file.mimetype,
        upsert: false,
      });

    if (error) throw error;

    const { data } = supabase.storage
      .from("messarea-images")
      .getPublicUrl(filePath);

    return res.status(201).json({ url: data.publicUrl });
  } catch (err) {
    next(err);
  }
};
