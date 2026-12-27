import { ZodError } from 'zod';

const DATABASE_ERRORS = {
  ER_DUP_ENTRY: [409, 'That value is already in use'],
  ER_ROW_IS_REFERENCED_2: [409, 'Still in use by other records, so it cannot be deleted'],
  ER_NO_REFERENCED_ROW_2: [400, 'Refers to a record that does not exist'],
};

export function notFoundHandler(req, res) {
  res.status(404).json({ error: 'Route not found' });
}

// Express recognises an error handler by its four parameters
// eslint-disable-next-line no-unused-vars
export function errorHandler(error, req, res, next) {
  if (error instanceof ZodError) {
    const details = error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    return res.status(400).json({ error: 'Invalid request', details });
  }
  if (DATABASE_ERRORS[error.code]) {
    const [status, message] = DATABASE_ERRORS[error.code];
    return res.status(status).json({ error: message });
  }
  if (error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ error: error.message });
  }
  console.error(error);
  res.status(500).json({ error: 'Internal server error' });
}
