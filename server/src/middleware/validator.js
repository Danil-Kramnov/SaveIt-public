// Validate registration data
export const validateRegister = (req, res, next) => {
  const { email, password, firstName, lastName } = req.body;
  const errors = [];

  // Email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || !emailRegex.test(email)) {
    errors.push('Valid email is required');
  }

  // Password must be at least 8 characters
  if (!password || password.length < 8) {
    errors.push('Password must be at least 8 characters');
  }

  // First name is required
  if (!firstName || firstName.trim().length === 0) {
    errors.push('First name is required');
  }

  // Last name is required
  if (!lastName || lastName.trim().length === 0) {
    errors.push('Last name is required');
  }

  // If any errors, return them to the user
  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }

  // If all valid, continue to the route handler
  next();
};

// Validate login data
export const validateLogin = (req, res, next) => {
  const { email, password } = req.body;
  const errors = [];

  if (!email) {
    errors.push('Email is required');
  }

  if (!password) {
    errors.push('Password is required');
  }

  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }

  next();
};
