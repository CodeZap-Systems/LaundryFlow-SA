const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const prisma = require("../client");
const {
  makeReferralCode,
  getPlatformBaseUrl,
  buildReferralPayload,
} = require("../services/referralHelpers");

const bcryptRounds = Number(process.env.BCRYPT_ROUNDS || 10);
const maxReferralCodeRetries = 5;

function ensureJwtSecret() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error(
      "JWT_SECRET is missing or too weak. Use at least 32 characters.",
    );
  }
}

function validateAuthInput({ phone, password, name }) {
  if (
    name !== undefined &&
    (typeof name !== "string" ||
      name.trim().length < 2 ||
      name.trim().length > 80)
  ) {
    return "Name must be between 2 and 80 characters";
  }
  if (
    !phone ||
    typeof phone !== "string" ||
    phone.replace(/\D/g, "").length < 9
  ) {
    return "Invalid phone number";
  }
  if (!password || typeof password !== "string" || password.length < 8) {
    return "Password must be at least 8 characters";
  }
  return null;
}

exports.register = async (req, res, next) => {
  try {
    const {
      name,
      phone,
      password,
      role = "CUSTOMER",
      vehicleType,
      referralCode,
      vertical = "laundryflow",
    } = req.body;

    const inputError = validateAuthInput({ name, phone, password });
    if (inputError) {
      return res.status(400).json({ message: inputError });
    }

    ensureJwtSecret();

    // Validate referral code if provided
    let referrer = null;
    if (typeof referralCode === "string" && referralCode.trim()) {
      referrer = await prisma.user.findUnique({
        where: { referralCode: referralCode.trim().toUpperCase() },
        select: { id: true, name: true, referralCode: true },
      });

      if (!referrer) {
        return res.status(400).json({ message: "Invalid referral code." });
      }
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, bcryptRounds);

    let user = null;
    for (let attempt = 1; attempt <= maxReferralCodeRetries; attempt += 1) {
      const userReferralCode = makeReferralCode(
        `${phone}-${Date.now()}-${Math.random()}`,
      );

      try {
        user = await prisma.user.create({
          data: {
            name,
            phone,
            password: hashedPassword,
            role,
            referralCode: userReferralCode,
            referredByUserId: referrer?.id || null,
          },
        });
        break;
      } catch (createError) {
        const isReferralCodeCollision =
          createError &&
          createError.code === "P2002" &&
          Array.isArray(createError.meta?.target) &&
          createError.meta.target.includes("referralCode");

        if (!isReferralCodeCollision || attempt === maxReferralCodeRetries) {
          throw createError;
        }
      }
    }

    // If registering a driver, create Driver record
    if (role === "DRIVER" && vehicleType) {
      await prisma.driver.create({
        data: {
          userId: user.id,
          vehicleType,
        },
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: user.id, phone: user.phone, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "7d" },
    );

    // Return token and user (without password)
    const { password: _, ...userWithoutPassword } = user;

    // Build referral payload for response
    const baseUrl = getPlatformBaseUrl(req.protocol, req.get("host"));
    const referral = buildReferralPayload(user, vertical, baseUrl);

    res.status(201).json({
      token,
      user: userWithoutPassword,
      referral,
      referralStatus: referrer
        ? {
            referredByUserId: referrer.id,
            referredByName: referrer.name,
            rewardCondition:
              "Referral points are only paid after the referred client completes a paid order.",
          }
        : null,
    });
  } catch (error) {
    next(error);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { phone, password } = req.body;

    const inputError = validateAuthInput({ phone, password });
    if (inputError) {
      return res.status(400).json({ message: inputError });
    }

    ensureJwtSecret();

    // Find user by phone
    const user = await prisma.user.findUnique({
      where: { phone },
    });

    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Compare password
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: user.id, phone: user.phone, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "7d" },
    );

    // Return token and user (without password)
    const { password: _, ...userWithoutPassword } = user;
    res.status(200).json({
      token,
      user: userWithoutPassword,
    });
  } catch (error) {
    next(error);
  }
};
