export const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const isProd = process.env.NODE_ENV === "production";

  if (statusCode >= 500 && !isProd) {
    console.error(err);
  }

  if (err.code === "23505") {
    return res.status(409).json({
      message: err.detail || "Resource already exists",
    });
  }

  return res.status(statusCode).json({
    message: err.message || "Internal server error",
    ...(err.code ? { code: err.code } : {}),
  });
};
