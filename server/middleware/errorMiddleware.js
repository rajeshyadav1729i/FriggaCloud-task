const mongoose = require("mongoose");

const errorMiddleware = (error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof mongoose.Error.ValidationError) {
    return res.status(400).json({ message: "Task validation failed" });
  }
  if (error instanceof mongoose.Error.CastError) {
    return res.status(400).json({ message: "Invalid task data" });
  }

  const errorStatus = error.status || error.statusCode;
  const status =
    Number.isInteger(errorStatus) && errorStatus >= 400 && errorStatus <= 599
      ? errorStatus
      : 500;
  if (status >= 500) {
    console.error("Unhandled API error:", error.message);
    return res.status(500).json({ message: "Internal server error" });
  }
  return res.status(status).json({ message: error.message || "Invalid request" });
};

module.exports = errorMiddleware;
