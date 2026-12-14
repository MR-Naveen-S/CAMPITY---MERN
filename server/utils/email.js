const COLLEGE_EMAIL_DOMAIN = (process.env.COLLEGE_EMAIL_DOMAIN || 'kpriet.ac.in')
  .trim()
  .replace(/^@/, '')
  .toLowerCase();

const isCollegeEmail = (email) => {
  if (typeof email !== 'string') return false;
  const normalizedEmail = email.trim().toLowerCase();
  const separator = normalizedEmail.lastIndexOf('@');
  return separator > 0 && normalizedEmail.slice(separator + 1) === COLLEGE_EMAIL_DOMAIN;
};

module.exports = { COLLEGE_EMAIL_DOMAIN, isCollegeEmail };
