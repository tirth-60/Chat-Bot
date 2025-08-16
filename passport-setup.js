const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const LocalStrategy = require('passport-local').Strategy;
const bcrypt = require('bcrypt');
const db = require('./database'); // Correctly import the single db instance

passport.serializeUser((user, done) => {
    done(null, user.id);
});

passport.deserializeUser((id, done) => {
    db.get('SELECT * FROM users WHERE id = ?', [id], (err, user) => {
        // If user is not found, passport will clear the session.
        done(err, user || false);
    });
});

passport.use(new LocalStrategy(
    (username, password, done) => {
        db.get('SELECT * FROM users WHERE username = ?', [username], (err, user) => {
            if (err) { return done(err); }
            if (!user || !user.password) { // User not found or has no local password
                return done(null, false, { message: 'Incorrect username or password.' });
            }
            bcrypt.compare(password, user.password, (err, res) => {
                if (err) { return done(err); }
                if (res) {
                    return done(null, user);
                } else {
                    return done(null, false, { message: 'Incorrect username or password.' });
                }
            });
        });
    }
));

passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: "/auth/google/callback"
}, (accessToken, refreshToken, profile, done) => {
    // `db` is correctly in scope here
    db.get('SELECT * FROM users WHERE google_id = ?', [profile.id], (err, user) => {
        if (err) { return done(err); }
        if (user) {
            return done(null, user);
        } else {
            // Create a new user with Google profile information
            db.run('INSERT INTO users (google_id, username) VALUES (?, ?)', [profile.id, profile.displayName], function(err) {
                if (err) { return done(err); }
                // Retrieve the newly created user to pass to the `done` callback
                db.get('SELECT * FROM users WHERE id = ?', [this.lastID], (err, newUser) => {
                    return done(err, newUser);
                });
            });
        }
    });
}));
