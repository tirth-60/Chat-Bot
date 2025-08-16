
const passport = require('passport');

function loginHandler(req, res, next) {
    passport.authenticate('local', (err, user, info) => {
        if (err) {
            return next(err);
        }
        if (!user) {
            return res.status(401).json({ error: info.message });
        }
        req.logIn(user, (err) => {
            if (err) {
                return next(err);
            }
            return res.json({ success: true });
        });
    })(req, res, next);
}

module.exports = loginHandler;
