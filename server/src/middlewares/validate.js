export const validate = (schema, target = "body") => {
  return (req, res, next) => {
    const parsed = schema.safeParse(req[target]);
    if (!parsed.success) {
      const errors = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      return res.status(400).json({
        message: errors[0]?.message || "Validation failed",
        errors,
      });
    }
    req[target] = parsed.data;
    next();
  };
};
