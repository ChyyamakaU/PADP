export function validateBody(zodSchema) {
  return (req, res, next) => {
    const parsed = zodSchema.safeParse(req.body);
    if (!parsed.success) {
      const flattened = parsed.error.flatten();
      return res.status(400).json({
        error: 'Validation failed',
        details: flattened.fieldErrors,
        formErrors: flattened.formErrors,
      });
    }
    req.body = parsed.data;
    return next();
  };
}
