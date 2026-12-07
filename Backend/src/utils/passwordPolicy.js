const ApiError = require("./ApiError");

function validatePassword(password) {
  if (typeof password !== "string" || !password.length) {
    throw new ApiError(400, "Password is required");
  }
}

module.exports = { validatePassword };
