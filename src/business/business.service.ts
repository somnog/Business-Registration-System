import { Injectable, NotFoundException, ConflictException, UnauthorizedException } from '@nestjs/common';
import { ApplicationStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBusinessDto } from './dto/create-business.dto';
import { UpdateBusinessDto } from './dto/update-business.dto';

@Injectable()
export class BusinessService {
  constructor(private prisma: PrismaService) {}

  // Create new business
  async create(ownerId: string, dto: CreateBusinessDto) {
    if (!ownerId) {
      throw new UnauthorizedException('User not authenticated');
    }

    const existing = await this.prisma.business.findUnique({
      where: { businessName: dto.businessName },
    });

    if (existing) {
      throw new ConflictException('Business with this name already exists');
    }

    try {
      const business = await this.prisma.business.create({
        data: {
          ...dto,
          application: {
            create: {
              userId: ownerId,
              status: ApplicationStatus.PENDING,
              applicationNumber: `APP-${Date.now()}`,
            },
          },
        },
      });

      return { success: true, message: 'Business created successfully', data: business };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2003') {
          throw new NotFoundException('Owner account not found');
        }
        if (error.code === 'P2002') {
          throw new ConflictException('Business with this name already exists');
        }
      }
      throw error;
    }
  }

  async findAll() {
    const businesses = await this.prisma.business.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return { success: true, data: businesses };
  }

  // Fetch single business for logged-in user
  async findUserBusiness(userId: string) {
    // First try to find business with application linked to user
    let business = await this.prisma.business.findFirst({
      where: {
        application: {
          userId,
        },
      },
      include: {
        application: true,
      },
    });

    // If not found, try to find business created by user (fallback)
    if (!business) {
      const application = await this.prisma.businessRegistration.findFirst({
        where: { userId },
        include: { business: true },
      });

      if (application && application.business) {
        business = {
          ...application.business,
          application: application,
        } as any;
      }
    }

    if (!business) {
      throw new NotFoundException('Business not found');
    }

    return business;
  }

  // Fetch business by user
  async findMyBusinesses(userId: string) {
    const businesses = await this.prisma.business.findMany({
      where: {
        application: {
          userId,
        },
      },
      include: {
        application: true,
      },
    });

    return { success: true, data: businesses };
  }

  // Single business by ID
  async findOne(id: string) {
    const business = await this.prisma.business.findUnique({
      where: { id },
      include: { application: true },
    });

    if (!business) throw new NotFoundException('Business not found');

    return { success: true, data: business };
  }

  // Update
  async update(id: string, dto: UpdateBusinessDto) {
    try {
      const business = await this.prisma.business.update({
        where: { id },
        data: dto,
      });
      return { success: true, message: 'Business updated successfully', data: business };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException('Business not found');
      }
      throw error;
    }
  }

  // Delete
  async remove(id: string) {
    try {
      const business = await this.prisma.business.delete({
        where: { id },
      });
      return { success: true, message: 'Business deleted successfully', data: business };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException('Business not found');
      }
      throw error;
    }
  }
}
