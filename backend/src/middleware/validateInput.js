/**
 * Input validation middleware.
 */

const { createError } = require('./errorHandler');

/**
 * Validates that required body fields are present and non-empty strings.
 * @param {string[]} fields - Array of required field names.
 */
function requireBodyFields(...fields) {
  return (req, res, next) => {
    const body = req.body || {};
    const missing = [];
    for (const field of fields) {
      if (body[field] === undefined || body[field] === null || body[field] === '') {
        missing.push(field);
      }
    }
    if (missing.length > 0) {
      return next(createError(400, `Missing required fields: ${missing.join(', ')}`));
    }
    next();
  };
}

/**
 * Validates that required query parameters are present.
 * @param {string[]} params - Array of required query parameter names.
 */
function requireQueryParams(...params) {
  return (req, res, next) => {
    const missing = [];
    for (const param of params) {
      if (!req.query[param]) {
        missing.push(param);
      }
    }
    if (missing.length > 0) {
      return next(createError(400, `Missing required query parameters: ${missing.join(', ')}`));
    }
    next();
  };
}

/**
 * Validates that a parameter is a positive integer.
 */
function requireIntParam(paramName) {
  return (req, res, next) => {
    const raw = String(req.params[paramName] ?? '');
    if (!/^\d+$/.test(raw)) {
      return next(createError(400, `Parameter '${paramName}' must be a positive integer`));
    }
    const value = parseInt(raw, 10);
    if (isNaN(value) || value < 1) {
      return next(createError(400, `Parameter '${paramName}' must be a positive integer`));
    }
    req.params[paramName] = value;
    next();
  };
}

module.exports = { requireBodyFields, requireQueryParams, requireIntParam };
