import authServices from "../services/auth.services.js";
import jwtUtils from "../utils/jwt.js";

const authCookieOptions = {
  httpOnly: true,
  maxAge: 86400 * 1000,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
};

const login = async (req, res) => {
  try {
    const data = await authServices.login(req.body);
    const token = jwtUtils.generateToken(data);
    res.cookie("authToken", token, authCookieOptions);
    res.json(data);

  } catch (error) {
    res.status(400).json({ message: error.message });
  }

};

const register = async (req, res) => {
  try {
    const data = await authServices.register(req.body);
    const token = jwtUtils.generateToken(data);
    res.cookie("authToken", token, authCookieOptions);
    res.status(201).json(data);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const me = async (req, res) => {
  try {
    res.json(await authServices.getMe(req.user.id));
  } catch (error) {
    res.status(404).json({ message: error.message });
  }
};

const updateProfile = async (req, res) => {
  try {
    res.json(await authServices.updateProfile(req.user.id, req.body));
  } catch (error) {
    const status = error.code === "EMAIL_ALREADY_USED" ? 409 : 400;
    res.status(status).json({ message: error.message });
  }
};

const updatePassword = async (req, res) => {
  try {
    res.json(await authServices.updatePassword(req.user.id, req.body));
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const logout = (req, res) => {
  res.clearCookie("authToken", {
    httpOnly: authCookieOptions.httpOnly,
    sameSite: authCookieOptions.sameSite,
    secure: authCookieOptions.secure,
  });
  res.json({ message: "Logged out" });
};

export default { login, register, me, updateProfile, updatePassword, logout };