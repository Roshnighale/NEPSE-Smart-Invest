/*
 * NoSQL-injection protection.
 * Removes any object key that starts with "$" or contains "." from the request
 * body, query and URL params. Example attack this blocks:
 *   { "email": { "$ne": null }, "password": "x" }
 */
function clean(value) {
  if (Array.isArray(value)) {
    value.forEach(clean);
  } else if (value && typeof value === 'object') {
    for (const key of Object.keys(value)) {
      if (key.startsWith('$') || key.includes('.')) {
        delete value[key];
      } else {
        clean(value[key]);
      }
    }
  }
  return value;
}

function sanitizeRequest(req, res, next) {
  clean(req.body);
  clean(req.params);
  clean(req.query); // Express 5: req.query is read-only, so we clean its object in place
  next();
}

module.exports = { sanitizeRequest, clean };
