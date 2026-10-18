import jwtUtils from "../utils/jwt.js";

const auth = (req, res, next) => {
  try {
    const token = req.cookies.authToken; 
    req.user = jwtUtils.verifyToken(token);
    next();
  } catch {
    res.status(401).json({ message: "Session expired, login again" });
  }
};

export default auth;