import multer from "multer";

const allowedMimeTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (!allowedMimeTypes.has(file.mimetype)) {
      callback(new Error("Choose a JPEG, PNG, or WebP image."));
      return;
    }

    callback(null, true);
  },
});

const uploadPhoto = (req, res, next) => {
  upload.single("photo")(req, res, (error) => {
    if (!error) {
      next();
      return;
    }

    const status = error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE"
      ? 413
      : 400;
    res.status(status).json({ message: error.message });
  });
};

export default uploadPhoto;
