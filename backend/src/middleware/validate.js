import { AppError } from './errorHandler.js';

/**
 * Factory: validate req.body | req.query | req.params against a Zod schema.
 * Usage: validate(MySchema) or validate(MySchema, 'query')
 */
export const validate = (schema, source = 'body') => (req, res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    return next(result.error); // ZodError — caught by errorHandler
  }
  req[source] = result.data; // replace with parsed/coerced values
  next();
};
