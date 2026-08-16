import User from '../models/User.js';
import SellerProfile from '../models/SellerProfile.js';
import Cart from '../models/Cart.js';
import generateToken from '../utils/generateToken.js';
import crypto from 'crypto';
import sendEmail from '../utils/sendEmail.js';

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req, res) => {
  return res.status(400).json({ message: 'Email/password registration is disabled. Please continue with Google.' });
};

// @desc    Auth user & get token (Restricted to Admin for credentials login)
// @route   POST /api/auth/login
// @access  Public
export const authUser = async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });

    if (user && (await user.matchPassword(password))) {
      // Only permit admin role login via credentials to prevent customer/seller breach
      if (user.role !== 'admin') {
        return res.status(403).json({ message: 'Access denied: Administrator role required.' });
      }

      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id),
        phoneNumber: user.phoneNumber,
      });
    } else {
      res.status(401).json({ message: 'Invalid email or password.' });
    }
  } catch (error) {
    console.error('Credentials login error:', error);
    res.status(500).json({ message: 'Server error during login.' });
  }
};

// @desc    Sync / Authenticate user via Google OAuth (called by NextAuth backend callback)
// @route   POST /api/auth/google-login
// @access  Public
export const googleLogin = async (req, res) => {
  const { name, email, googleId } = req.body;

  try {
    let user = await User.findOne({ email });

    if (!user) {
      // Use pre-hashed password placeholder to avoid CPU-bound bcrypt hashing during Google OAuth logins
      const PRE_HASHED_PASSWORD = '$2a$10$L.wV0xXyFq7d2r.JkF1nEe2hC4i.6U0tOQyvK5rW/Ue1z4z8.gO.W';
      user = await User.create({
        name,
        email,
        password: PRE_HASHED_PASSWORD,
        role: 'customer', // Google signup default is customer
        isVerified: true,
      });

      // Initialize empty Cart for the user
      await Cart.create({ user: user._id, items: [] });
    }

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      phoneNumber: user.phoneNumber || '',
      isVerified: user.isVerified,
      token: generateToken(user._id),
    });
  } catch (error) {
    console.error('Google login controller error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get user profile details
// @route   GET /api/auth/me
// @access  Private
export const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (user) {
      let sellerDetails = null;
      if (user.role === 'seller') {
        sellerDetails = await SellerProfile.findOne({ user: user._id });
      }

      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified,
        sellerDetails,
      });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Upgrade existing customer to seller
// @route   POST /api/auth/become-seller
// @access  Private
export const becomeSeller = async (req, res) => {
  let { shopName, shopDescription } = req.body;

  if (!shopName) {
    return res.status(400).json({ message: 'Shop name is required for seller registration' });
  }

  shopName = shopName.trim();
  if (shopDescription) shopDescription = shopDescription.trim();

  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.role === 'seller') {
      return res.status(400).json({ message: 'User is already a seller' });
    }

    // Verify shop name unique
    const shopExists = await SellerProfile.findOne({ shopName });
    if (shopExists) {
      return res.status(400).json({ message: 'Shop name is already taken' });
    }

    // Create Seller Profile
    await SellerProfile.create({
      user: user._id,
      shopName,
      shopDescription: shopDescription || '',
      isApproved: false,
    });

    // Update user role
    user.role = 'seller';
    await user.save();

    res.status(200).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isVerified: user.isVerified,
      sellerApproved: false,
      token: generateToken(user._id),
    });
  } catch (error) {
    console.error('Become seller error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
export const updateUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (user) {
      user.name = req.body.name || user.name;
      user.email = req.body.email || user.email;
      user.phoneNumber = req.body.phoneNumber || user.phoneNumber;

      if (req.body.password) {
        user.password = req.body.password;
      }

      const updatedUser = await user.save();

      res.json({
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        phoneNumber: updatedUser.phoneNumber,
        isVerified: updatedUser.isVerified,
        token: generateToken(updatedUser._id),
      });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get user addresses
// @route   GET /api/auth/addresses
// @access  Private
export const getUserAddresses = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user.addresses || []);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Add user address
// @route   POST /api/auth/addresses
// @access  Private
export const addUserAddress = async (req, res) => {
  const { name, phone, street, city, state, zipCode, country, isDefault } = req.body;
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (isDefault) {
      user.addresses.forEach(addr => addr.isDefault = false);
    }

    user.addresses.push({
      name,
      phone,
      street,
      city,
      state,
      zipCode,
      country: country || 'India',
      isDefault: isDefault || false,
    });

    await user.save();
    res.status(201).json(user.addresses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update user address
// @route   PUT /api/auth/addresses/:addressId
// @access  Private
export const updateUserAddress = async (req, res) => {
  const { name, phone, street, city, state, zipCode, country, isDefault } = req.body;
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const addr = user.addresses.id(req.params.addressId);
    if (!addr) {
      return res.status(404).json({ message: 'Address not found' });
    }

    if (isDefault) {
      user.addresses.forEach(a => a.isDefault = false);
    }

    addr.name = name || addr.name;
    addr.phone = phone || addr.phone;
    addr.street = street || addr.street;
    addr.city = city || addr.city;
    addr.state = state || addr.state;
    addr.zipCode = zipCode || addr.zipCode;
    addr.country = country || addr.country;
    addr.isDefault = isDefault !== undefined ? isDefault : addr.isDefault;

    await user.save();
    res.json(user.addresses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete user address
// @route   DELETE /api/auth/addresses/:addressId
// @access  Private
export const deleteUserAddress = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.addresses = user.addresses.filter(addr => addr._id.toString() !== req.params.addressId);
    await user.save();
    res.json(user.addresses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get user wishlist
// @route   GET /api/auth/wishlist
// @access  Private
export const getWishlist = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate({
      path: 'wishlist',
      select: 'name slug price compareAtPrice images stock rating'
    });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user.wishlist || []);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Add product to wishlist
// @route   POST /api/auth/wishlist
// @access  Private
export const addToWishlist = async (req, res) => {
  const { productId } = req.body;
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (!user.wishlist.includes(productId)) {
      user.wishlist.push(productId);
      await user.save();
    }
    
    res.status(200).json({ message: 'Added to wishlist', wishlist: user.wishlist });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Remove product from wishlist
// @route   DELETE /api/auth/wishlist/:productId
// @access  Private
export const removeFromWishlist = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.wishlist = user.wishlist.filter(id => id.toString() !== req.params.productId);
    await user.save();
    
    res.status(200).json({ message: 'Removed from wishlist', wishlist: user.wishlist });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Forgot Password - Request password reset email
// @route   POST /api/auth/forgot-password
// @access  Public
export const forgotPassword = async (req, res) => {
  return res.status(400).json({ message: 'Password reset is disabled. Please log in with Google.' });
};

// @desc    Reset Password - Commit new password
// @route   POST /api/auth/reset-password/:token
// @access  Public
export const resetPassword = async (req, res) => {
  return res.status(400).json({ message: 'Password reset is disabled. Please log in with Google.' });
};

// @desc    Check seller email status (Customer, Seller, or New)
// @route   GET /api/auth/check-seller-email
// @access  Public
export const checkSellerEmail = async (req, res) => {
  try {
    const { email } = req.query;
    if (!email) {
      return res.status(400).json({ message: 'Email query parameter is required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.json({ status: 'new', message: 'Email is available. Please register as a new seller.' });
    }

    if (user.role === 'seller' || user.role === 'admin') {
      return res.json({ status: 'seller', message: 'This email is already registered as a Seller. Please sign in.' });
    }

    return res.json({
      status: 'customer',
      message: 'This email is registered as a Customer. Please fill out your Shop details to register as a Seller.',
    });
  } catch (error) {
    console.error('Error checking seller email:', error);
    return res.status(500).json({ message: 'Server error checking email.' });
  }
};
