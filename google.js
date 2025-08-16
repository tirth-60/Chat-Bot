
const passport = require('passport');

const googleAuthHandler = passport.authenticate('google', { scope: ['profile', 'email'] });

module.exports = googleAuthHandler;
