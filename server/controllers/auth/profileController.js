import { User } from '../../models/User.js';
import { AuditLog } from '../../models/AuditLog.js';
import { EmailChangeRequest } from '../../models/EmailChangeRequest.js';

/**
 * PATCH /api/auth/profile
 * Update authenticated citizen's name and/or phone number (when phone is present)
 */
export const updateCitizenProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User account not found.' });
    }

    const { name, phone } = req.body;
    const updatedFields = [];

    if (typeof name === 'string' && name.trim() && name.trim() !== user.name) {
      user.name = name.trim();
      updatedFields.push('name');
    }

    if (typeof phone === 'string' && phone.trim() && phone.trim() !== user.phone) {
      if (!user.phone) {
        return res.status(400).json({
          success: false,
          message: 'Phone number cannot be updated because no phone number was registered with this account.'
        });
      }
      user.phone = phone.trim();
      updatedFields.push('phone');
    }

    if (updatedFields.length === 0) {
      return res.status(200).json({
        success: true,
        message: 'No changes detected.',
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          status: user.status,
          createdAt: user.createdAt
        }
      });
    }

    await user.save();

    await AuditLog.logAction({
      action: 'CITIZEN_PROFILE_UPDATED',
      performedBy: { userId: user._id, name: user.name, email: user.email, role: user.role },
      targetType: 'User',
      targetId: user._id,
      details: `Updated profile fields: ${updatedFields.join(', ')}`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        status: user.status,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    console.error('[updateCitizenProfile Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to update profile.' });
  }
};

/**
 * DELETE /api/auth/account
 * Permanently delete authenticated citizen account after password verification
 */
export const deleteCitizenAccount = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User account not found.' });
    }

    if (user.role !== 'CITIZEN') {
      return res.status(403).json({
        success: false,
        message: 'Only citizen accounts can be self-deleted from the profile portal.'
      });
    }

    const { password } = req.body;
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Incorrect password. Account deletion cancelled.'
      });
    }

    await AuditLog.logAction({
      action: 'CITIZEN_ACCOUNT_DELETED',
      performedBy: { userId: user._id, name: user.name, email: user.email, role: user.role },
      targetType: 'User',
      targetId: user._id,
      details: `Citizen permanently deleted their account (${user.email})`,
      ipAddress: req.ip
    });

    await EmailChangeRequest.deleteMany({ user: user._id });
    await User.deleteOne({ _id: user._id });

    return res.status(200).json({
      success: true,
      message: 'Your account has been permanently deleted.'
    });
  } catch (error) {
    console.error('[deleteCitizenAccount Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to delete account.' });
  }
};
