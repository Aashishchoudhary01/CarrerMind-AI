import jwt from "jsonwebtoken";

const isAuth = async (req, res, next) => {
    try {
        const token = req.cookies.token;

        if (!token) {
            return res.status(401).json({ message: "Not authenticated. Please log in." });
        }

        const verifyToken = jwt.verify(token, process.env.JWT_SECRET);

        if (!verifyToken) {
            return res.status(401).json({ message: "Invalid or expired session. Please log in again." });
        }

        req.userId = verifyToken.userId;
        next();
    } catch (error) {
        // jwt.verify throws for expired/malformed tokens - that's a client
        // auth problem (401), not a server failure (500).
        return res.status(401).json({ message: `Authentication failed: ${error.message}` });
    }
};

export default isAuth;
