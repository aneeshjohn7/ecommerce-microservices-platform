import { UserRepository } from '../repositories/user.repository';
import { RoleRepository } from '../repositories/role.repository';
import { UserRoleRepository } from '../repositories/userRole.repository';
import { CacheService } from './cache.service';

export interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  roles: string[];
}

export class ProfileService {
  private readonly cacheKeyPrefix = 'user-profile';
  private readonly cacheTTL = 3600; // 1 hour in seconds

  constructor(
    private userRepository: UserRepository,
    private roleRepository: RoleRepository,
    private userRoleRepository: UserRoleRepository,
    private cacheService: CacheService,
  ) {}

  /**
   * Get user profile with caching
   * @param userId The user ID
   * @returns User profile object with roles
   */
  async getUserProfile(userId: string): Promise<UserProfile> {
    const cacheKey = `${this.cacheKeyPrefix}:${userId}`;

    // Try to get from cache first
    const cached = await this.cacheService.get<UserProfile>(cacheKey);
    if (cached) {
      return cached;
    }

    // If not in cache, fetch from database
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    const roles = await this.userRoleRepository.findRolesByUserId(userId);
    const roleNames = roles.map((role) => role.role.name);

    const userProfile: UserProfile = {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      roles: roleNames,
    };

    // Store in cache
    await this.cacheService.set(cacheKey, userProfile, this.cacheTTL);

    return userProfile;
  }

  /**
   * Invalidate user profile cache
   * @param userId The user ID
   * @note Call this method when user profile is updated
   * @future This should be called by updateUserProfile() after profile changes are persisted
   */
  async invalidateProfileCache(userId: string): Promise<void> {
    const cacheKey = `${this.cacheKeyPrefix}:${userId}`;
    await this.cacheService.delete(cacheKey);
  }
}
