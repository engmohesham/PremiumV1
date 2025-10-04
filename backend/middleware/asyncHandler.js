/**
 * Async handler to wrap around async/await route handlers
 * @param {Function} fn - The async route handler function
 * @returns {Function} A middleware function that handles async/await errors
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch((error) => {
    console.error('Async Handler Error:', error);
    next(error);
  });
};

module.exports = asyncHandler;
