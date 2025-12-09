import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ApplicationStatus } from '@prisma/client';

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  async getDashboardStats() {
    const totalUsers = await this.prisma.user.count();
    const totalBusinesses = await this.prisma.business.count();
    const totalApplications = await this.prisma.businessRegistration.count();

    const pendingApplications = await this.prisma.businessRegistration.count({
      where: { status: ApplicationStatus.PENDING },
    });

    const approvedApplications = await this.prisma.businessRegistration.count({
      where: { status: ApplicationStatus.APPROVED },
    });

    const rejectedApplications = await this.prisma.businessRegistration.count({
      where: { status: ApplicationStatus.REJECTED },
    });

    const recentApplications = await this.prisma.businessRegistration.findMany({
      include: { business: true, user: true },
      orderBy: { submittedAt: 'desc' },
      take: 5,
    });

    const recentBusinesses = await this.prisma.business.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
    });

    return {
      totalUsers,
      totalBusinesses,
      totalApplications,
      pendingApplications,
      approvedApplications,
      rejectedApplications,
      recentApplications,
      recentBusinesses,
    };
  }

  // Get all businesses (admin only)
  async getAllBusinesses() {
    return await this.prisma.business.findMany({
      include: {
        application: {
          include: {
            user: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Get all users (admin only)
  async getAllUsers() {
    return await this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  // Activate user
  async activateUser(id: string) {
    // In a real app, you'd have an 'active' field
    return await this.prisma.user.findUnique({ where: { id } });
  }

  // Deactivate user
  async deactivateUser(id: string) {
    // In a real app, you'd have an 'active' field
    return await this.prisma.user.findUnique({ where: { id } });
  }
}
