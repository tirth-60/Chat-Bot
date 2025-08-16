
function getUserHandler(req, res) {
    if (req.isAuthenticated()) {
        res.json({
            loggedIn: true,
            user: {
                id: req.user.id,
                username: req.user.username 
            }
        });
    } else {
        res.json({ loggedIn: false });
    }
}

module.exports = getUserHandler;
