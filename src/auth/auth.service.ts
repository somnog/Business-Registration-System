import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { EmailService } from '../email/email.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private emailService: EmailService,
  ) {}

  private generateOtp(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  async register(dto: RegisterDto) {
    // Check if user already exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    const hashed = await bcrypt.hash(dto.password, 10);

    try {
      // TEMPORARY: Auto-verify users (skip OTP)
      // TODO: Enable OTP after configuring SMTP credentials
      const user = await this.prisma.user.create({
        data: {
          fullName: dto.fullName,
          email: dto.email,
          password: hashed,
          phoneNumber: dto.phoneNumber,
          isVerified: true, // Auto-verify for now
        },
      });

      const { password, verificationOtp, verificationOtpExpires, ...userWithoutSensitive } = user;

      return {
        success: true,
        message: 'Registration successful! You can now log in.',
        data: {
          user: userWithoutSensitive,
        },
      };

      /*
      // ORIGINAL OTP FLOW (Enable after SMTP configuration)
      const otp = this.generateOtp();
      const otpExpires = new Date(Date.now() + 10 * 60 * 1000);

      const user = await this.prisma.user.create({
        data: {
          fullName: dto.fullName,
          email: dto.email,
          password: hashed,
          phoneNumber: dto.phoneNumber,
          verificationOtp: otp,
          verificationOtpExpires: otpExpires,
          isVerified: false,
        },
      });

      await this.emailService.sendVerificationOTP(user.email, otp, user.fullName);

      const { password, verificationOtp, verificationOtpExpires, ...userWithoutSensitive } = user;

      return {
        success: true,
        message: 'Registration successful! Please check your email for OTP verification.',
        data: {
          user: userWithoutSensitive,
          requiresVerification: true,
        },
      };
      */
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      console.error('Registration failed:', error);
      throw new InternalServerErrorException('Failed to register user');
    }
  }

  async login(dto: LoginDto) {
    try {
      const user = await this.prisma.user.findUnique({
        where: { email: dto.email },
      });

      if (!user) {
        throw new UnauthorizedException('Invalid email or password');
      }

      const isMatch = await bcrypt.compare(dto.password, user.password);
      if (!isMatch) {
        throw new UnauthorizedException('Invalid email or password');
      }

      // TEMPORARY: Skip OTP verification for testing
      // TODO: Enable OTP after configuring SMTP credentials
      
      // Auto-verify user if not verified
      if (!user.isVerified) {
        await this.prisma.user.update({
          where: { id: user.id },
          data: { isVerified: true },
        });
      }

      // Generate JWT token directly (skip OTP)
      const token = this.jwt.sign({ 
        id: user.id, 
        email: user.email, 
        role: user.role 
      });

      const { password, verificationOtp, verificationOtpExpires, resetOtp, resetOtpExpires, ...userWithoutSensitive } = user;

      return {
        success: true,
        message: 'Login successful',
        data: {
          user: { ...userWithoutSensitive, isVerified: true },
          accessToken: token,
        },
      };

      /* 
      // ORIGINAL OTP FLOW (Enable after SMTP configuration)
      
      // Check if user email is verified
      if (!user.isVerified) {
        const otp = this.generateOtp();
        const otpExpires = new Date(Date.now() + 10 * 60 * 1000);

        await this.prisma.user.update({
          where: { id: user.id },
          data: { 
            verificationOtp: otp, 
            verificationOtpExpires: otpExpires 
          },
        });

        await this.emailService.sendVerificationOTP(user.email, otp, user.fullName);

        return {
          success: false,
          message: 'Please verify your email first. A new OTP has been sent.',
          requiresVerification: true,
          email: user.email,
        };
      }

      // Generate login OTP
      const loginOtp = this.generateOtp();
      const loginOtpExpires = new Date(Date.now() + 10 * 60 * 1000);

      await this.prisma.user.update({
        where: { id: user.id },
        data: { 
          verificationOtp: loginOtp, 
          verificationOtpExpires: loginOtpExpires 
        },
      });

      // Send login OTP
      await this.emailService.sendLoginOTP(user.email, loginOtp, user.fullName);

      const { password, verificationOtp, verificationOtpExpires, resetOtp, resetOtpExpires, ...userWithoutSensitive } = user;

      return {
        success: true,
        message: 'OTP sent to your email. Please verify to continue.',
        requiresOTP: true,
        data: {
          user: userWithoutSensitive,
          email: user.email,
        },
      };
      */
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      console.error('Login failed:', error);
      throw new InternalServerErrorException('Failed to login');
    }
  }

  async logout(userId: string) {
    // In a production app, you might want to:
    // - Blacklist the token
    // - Remove refresh tokens from database
    // - Log the logout event
    // For now, we just return success
    return {
      success: true,
      message: 'Logged out successfully',
    };
  }

  /**
   * Verify OTP for email verification (after registration)
   */
  async verifyEmailOtp(dto: VerifyOtpDto) {
    try {
      const user = await this.prisma.user.findUnique({
        where: { email: dto.email },
      });

      if (!user) {
        throw new BadRequestException('User not found');
      }

      if (user.isVerified) {
        return { 
          success: true, 
          message: 'Email already verified. You can now log in.',
          alreadyVerified: true,
        };
      }

      if (!user.verificationOtp || !user.verificationOtpExpires) {
        throw new BadRequestException('No OTP found. Please request a new one.');
      }

      if (user.verificationOtp !== dto.otp) {
        throw new BadRequestException('Invalid OTP code');
      }

      if (user.verificationOtpExpires.getTime() < Date.now()) {
        throw new BadRequestException('OTP has expired. Please request a new one.');
      }

      // Mark user as verified
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          isVerified: true,
          verificationOtp: null,
          verificationOtpExpires: null,
        },
      });

      return {
        success: true,
        message: 'Email verified successfully! You can now log in.',
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      console.error('Email OTP verification failed:', error);
      throw new InternalServerErrorException('Failed to verify email OTP');
    }
  }

  /**
   * Verify OTP for login
   */
  async verifyLoginOtp(dto: VerifyOtpDto) {
    try {
      const user = await this.prisma.user.findUnique({
        where: { email: dto.email },
      });

      if (!user) {
        throw new BadRequestException('User not found');
      }

      if (!user.isVerified) {
        throw new BadRequestException('Please verify your email first');
      }

      if (!user.verificationOtp || !user.verificationOtpExpires) {
        throw new BadRequestException('No OTP found. Please log in again.');
      }

      if (user.verificationOtp !== dto.otp) {
        throw new BadRequestException('Invalid OTP code');
      }

      if (user.verificationOtpExpires.getTime() < Date.now()) {
        throw new BadRequestException('OTP has expired. Please log in again.');
      }

      // Clear OTP and generate access token
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          verificationOtp: null,
          verificationOtpExpires: null,
        },
      });

      const token = this.jwt.sign({ 
        id: user.id, 
        email: user.email, 
        role: user.role 
      });

      const { password, verificationOtp, verificationOtpExpires, resetOtp, resetOtpExpires, ...userWithoutSensitive } = user;

      return {
        success: true,
        message: 'Login successful',
        data: {
          user: userWithoutSensitive,
          accessToken: token,
        },
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      console.error('Login OTP verification failed:', error);
      throw new InternalServerErrorException('Failed to verify login OTP');
    }
  }

  /**
   * Resend OTP (for both email verification and login)
   */
  async resendOtp(email: string) {
    try {
      const user = await this.prisma.user.findUnique({
        where: { email },
      });

      if (!user) {
        throw new BadRequestException('User not found');
      }

      const otp = this.generateOtp();
      const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          verificationOtp: otp,
          verificationOtpExpires: otpExpires,
        },
      });

      // Send appropriate email based on verification status
      if (!user.isVerified) {
        await this.emailService.sendVerificationOTP(user.email, otp, user.fullName);
      } else {
        await this.emailService.sendLoginOTP(user.email, otp, user.fullName);
      }

      return {
        success: true,
        message: 'New OTP sent to your email',
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      console.error('Resend OTP failed:', error);
      throw new InternalServerErrorException('Failed to resend OTP');
    }
  }
}
