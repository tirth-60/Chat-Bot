
function logoutHandler(req, res) {
    req.logout(function(err) {
        if (err) { 
            console.error("Logout error:", err);
            return res.status(500).json({ error: "Error during logout" });
        }
        req.session.destroy(() => {
            res.clearCookie('connect.sid'); // Or your session cookie name
            res.json({ success: true });
        });
    });
}

module.exports = logoutHandler;
