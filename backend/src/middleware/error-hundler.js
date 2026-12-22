export const errorHandler = (err, req, res, next) => {
  console.error("Error:", err.message || err);

  if (err.type === "entity.too.large" || err.status === 413) {
    return res.status(413).json({
      success: false,
      message:
        "Attached file is too large for the server. Please choose a smaller image or file.",
    });
  }

  return res.status(err.status || 500).json({
    success: false,
    message: err.message || "Something went wrong. Try again later.",
  });
};
