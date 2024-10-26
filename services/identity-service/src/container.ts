 
import { UserRepository } from './repositories/user.repository';
import { RoleRepository } from './repositories/role.repository';
import { UserRoleRepository } from './repositories/userRole.repository';
import { RefreshTokenRepository } from './repositories/refreshToken.repository';

import { AuthService } from './services/auth.service';
import { AuthController } from './controllers/auth.controller';
import prisma from './config/database';
import { ProfileService } from './services/profile.service';
import { ProfileController } from './controllers/profile.controller';
import { CacheService } from './services/cache.service';


// Repositories
const userRepository = new UserRepository(prisma);
const roleRepository = new RoleRepository(prisma);
const userRoleRepository = new UserRoleRepository(prisma);
const refreshTokenRepository = new RefreshTokenRepository(prisma);

// Services
const cacheService = new CacheService();

const authService = new AuthService(
  userRepository,
  roleRepository,
  userRoleRepository,
  refreshTokenRepository
);

const profileService = new ProfileService(
  userRepository,
  roleRepository,
  userRoleRepository,
  cacheService
);


// Controllers
export const authController = new AuthController(authService);
export const profileController = new ProfileController(profileService);