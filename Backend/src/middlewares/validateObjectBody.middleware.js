const ApiError = require("../utils/ApiError");

function validateObjectBody(req, res, next) {
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    return next(new ApiError(400, "Request body must be a JSON object"));
  }
  next();
}

module.exports = validateObjectBody;
