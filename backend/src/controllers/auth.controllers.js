const User = require('../models/user.models');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { Resend } = require('resend');

const resend = process.env.RESEND_API_KEY
    ? new Resend(process.env.RESEND_API_KEY)
    : null;

const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000
};

const generateToken = (id) => {

    return jwt.sign(
        { id },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
    );

};



const registerUser = async (req, res) => {

    try {

        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters"
            });
        }

        const existingUser = await User.findOne({
            email: email.trim().toLowerCase()
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const user = await User.create({
            name,
            email,
            password: hashedPassword
        });

        const token = generateToken(user._id);

        res.cookie('token', token, cookieOptions);

        return res.status(201).json({
            success: true,
            message: "User registered successfully",
            data: {
                id: user._id,
                name: user.name,
                email: user.email
            }
        });

    } 
    catch (error) {
    console.log("Registration error:", error.message);

    if (error.code === 11000) {
        return res.status(409).json({
            success: false,
            message: "Email already registered"
        });
    }

    return res.status(500).json({
        success: false,
        message: "Registration failed"
    });
}

};


// LOGIN
const loginUser = async (req, res) => {

    try {

        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        }).select('+password');

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const token = generateToken(user._id);

        res.cookie('token', token, cookieOptions);

        return res.status(200).json({
            success: true,
            message: "Login successful",
            data: {
                id: user._id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {

        console.log("Login error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Login failed"
        });

    }

};


// LOGOUT
const logoutUser = async (req, res) => {

res.clearCookie('token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    path: '/'
});

    return res.status(200).json({
        success: true,
        message: "Logout successful"
    });

};


// GET LOGGED-IN USER
const getMe = async (req, res) => {

    try {

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        return res.status(200).json({
            success: true,
            data: {
                id: user._id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {

        return res.status(500).json({
            success: false,
            message: "Failed to fetch user"
        });

    }

};

// FORGOT PASSWORD
const forgotPassword = async (req, res) => {
    try {
        if (!resend) {
            return res.status(503).json({
                success: false,
                message: "Password reset email is temporarily unavailable."
            });
        }

        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                success: false,
                message: "Email is required"
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        });

        
        if (!user) {
            return res.status(200).json({
                success: true,
                message: "If an account exists, a reset link will be sent."
            });
        }


        const resetToken = crypto.randomBytes(32).toString('hex');


        const hashedToken = crypto
            .createHash('sha256')
            .update(resetToken)
            .digest('hex');

        user.resetPasswordToken = hashedToken;
        user.resetPasswordExpires = Date.now() + 15 * 60 * 1000;

        await user.save();

        const resetURL =
            `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;

        const { error } = await resend.emails.send({
            from: process.env.EMAIL_FROM,
            to: user.email,
            subject: "Reset Your UNBLUR Password",
            html: `
                <div style="font-family: Arial, sans-serif; padding: 20px;">
                    <h2>Reset Your Password</h2>

                    <p>Hello ${user.name},</p>

                    <p>
                        We received a request to reset your UNBLUR password.
                    </p>

                    <a href="${resetURL}"
                       style="background: #6366f1;
                              color: white;
                              padding: 12px 20px;
                              text-decoration: none;
                              border-radius: 6px;">
                        Reset Password
                    </a>

                    <p>This link expires in 15 minutes.</p>

                    <p>If you didn't request this, ignore this email.</p>
                </div>
            `
        });

        if (error) {
            user.resetPasswordToken = undefined;
            user.resetPasswordExpires = undefined;
            await user.save();

            throw new Error(error.message);
        }

        return res.status(200).json({
            success: true,
            message: "If an account exists, a reset link will be sent."
        });

    } catch (error) {
        console.error("Forgot password error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to process password reset request"
        });
    }
};

// RESET PASSWORD
const resetPassword = async (req, res) => {
    try {
        const { token } = req.params;
        const { password } = req.body;

        if (!password || password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters"
            });
        }


        const hashedToken = crypto
            .createHash('sha256')
            .update(token)
            .digest('hex');


        const user = await User.findOne({
            resetPasswordToken: hashedToken,
            resetPasswordExpires: { $gt: Date.now() }
        }).select('+resetPasswordToken +resetPasswordExpires');

        if (!user) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired reset link"
            });
        }

  
        user.password = await bcrypt.hash(password, 12);

        user.resetPasswordToken = undefined;
        user.resetPasswordExpires = undefined;

        await user.save();

        return res.status(200).json({
            success: true,
            message: "Password reset successfully. Please log in."
        });

    } catch (error) {
        console.error("Reset password error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Password reset failed"
        });
    }
};


module.exports = {
    registerUser,
    loginUser,
    logoutUser,
    getMe,
    forgotPassword,
    resetPassword
};