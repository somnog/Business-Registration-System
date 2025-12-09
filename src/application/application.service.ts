import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SubmitApplicationDto } from './dto/submit-application.dto';
import { ReviewApplicationDto } from './dto/review-application.dto';
import { ApplicationStatus } from '@prisma/client';

@Injectable()
export class ApplicationService {
  constructor(private prisma: PrismaService) {}

  // --------------------------------------------
  // USER → CREATE APPLICATION (simplified - auto-links to user's business)
  // --------------------------------------------
  async createUserApplication(userId: string) {
    try {
      // Check if application already exists
      const existing = await this.prisma.businessRegistration.findFirst({
        where: { userId },
      });

      if (existing) {
        throw new ForbiddenException('Application already exists');
      }

      // Find user's business (try both methods)
      let business = await this.prisma.business.findFirst({
        where: {
          application: {
            userId,
          },
        },
      });

      // If not found, try to find any business linked to this user
      if (!business) {
        const userApplication = await this.prisma.businessRegistration.findFirst({
          where: { userId },
          include: { business: true },
        });
        
        if (userApplication) {
          business = userApplication.business;
        }
      }

      if (!business) {
        throw new NotFoundException('Please register your business first');
      }

      const application = await this.prisma.businessRegistration.create({
        data: {
          userId,
          businessId: business.id,
          status: ApplicationStatus.PENDING,
          applicationNumber: `APP-${Date.now()}`,
        },
        include: {
          business: true,
        },
      });

      return {
        success: true,
        message: 'Application created successfully',
        data: application,
      };
    } catch (error) {
      // If it's already a known exception, rethrow it
      if (error instanceof ForbiddenException || error instanceof NotFoundException) {
        throw error;
      }
      // Log and throw generic error
      console.error('Error creating user application:', error);
      throw new Error('Failed to create application');
    }
  }

  // --------------------------------------------
  // USER → GET USER'S APPLICATION
  // --------------------------------------------
  async findUserApplication(userId: string) {
    const fallback = { hasApplication: false, application: null };

    try {
      if (!userId) {
        return fallback;
      }

      const application = await this.prisma.businessRegistration.findFirst({
        where: { userId },
        include: {
          business: {
            select: {
              businessName: true,
              industry: true,
              city: true,
              businessType: true,
            },
          },
          user: {
            select: {
              id: true,
              fullName: true,
              email: true,
            },
          },
        },
        orderBy: { submittedAt: 'desc' },
      });

      if (!application) {
        return fallback;
      }

      return {
        hasApplication: true,
        application: {
          id: application.id,
          status: application.status,
          applicationNumber: application.applicationNumber ?? null,
          rejectionReason: application.rejectionReason ?? null,
          licenseNumber: application.licenseNumber ?? null,
          submittedAt: application.submittedAt,
          reviewedAt: application.reviewedAt ?? null,
          licenseIssuedAt: application.licenseIssuedAt ?? null,
          business: application.business
            ? {
                businessName: application.business.businessName ?? '',
                industry: application.business.industry ?? '',
                city: application.business.city ?? '',
                businessType: application.business.businessType ?? null,
              }
            : null,
          user: application.user
            ? {
                id: application.user.id,
                fullName: application.user.fullName ?? '',
                email: application.user.email ?? '',
              }
            : null,
        },
      };
    } catch (error) {
      console.error('Error fetching user application:', error);
      return fallback;
    }
  }

  // --------------------------------------------
  // USER → SUBMIT APPLICATION
  // --------------------------------------------
  async submit(userId: string, dto: SubmitApplicationDto) {
    // Check business exists
    const business = await this.prisma.business.findUnique({
      where: { id: dto.businessId },
    });

    if (!business) throw new NotFoundException('Business not found');

    return this.prisma.businessRegistration.create({
      data: {
        userId,
        businessId: dto.businessId,
        status: ApplicationStatus.PENDING,
        applicationNumber: `APP-${Date.now()}`,
      },
    });
  }

  // --------------------------------------------
  // USER → VIEW MY APPLICATIONS
  // --------------------------------------------
  async findMyApplications(userId: string) {
    return this.prisma.businessRegistration.findMany({
      where: { userId },
      include: { business: true },
      orderBy: { submittedAt: 'desc' },
    });
  }

  // --------------------------------------------
  // ADMIN → VIEW ALL APPLICATIONS
  // --------------------------------------------
  async findAll() {
    return this.prisma.businessRegistration.findMany({
      include: {
        business: true,
        user: true,
      },
      orderBy: { submittedAt: 'desc' },
    });
  }

  // --------------------------------------------
  // ADMIN → APPROVE OR REJECT
  // --------------------------------------------
  async reviewApplication(id: string, dto: ReviewApplicationDto) {
    const app = await this.prisma.businessRegistration.findUnique({
      where: { id },
    });

    if (!app) throw new NotFoundException('Application not found');

    if (dto.status === ApplicationStatus.REJECTED && !dto.rejectionReason) {
      throw new ForbiddenException('Rejection reason required');
    }

    return this.prisma.businessRegistration.update({
      where: { id },
      data: {
        status: dto.status,
        reviewedAt: new Date(),
        rejectionReason: dto.rejectionReason,
        licenseNumber:
          dto.status === ApplicationStatus.APPROVED
            ? `LIC-${Date.now()}`
            : null,
        licenseIssuedAt:
          dto.status === ApplicationStatus.APPROVED ? new Date() : null,
      },
    });
  }
}
