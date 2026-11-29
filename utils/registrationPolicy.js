function canRegisterAdmin() {
  return process.env.NODE_ENV !== 'production'
    || process.env.ALLOW_ADMIN_REGISTRATION === 'true';
}

module.exports = canRegisterAdmin;
