import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto, RegisterDto, VerifyOtpDto } from './dto';
import { JwtAuthGuard } from './jwt.guard';

@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  /**
   * Register new user
   * POST /auth/register
   * Sends OTP to email for verification
   */
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  /**
   * Login user
   * POST /auth/login
   * Sends OTP to email for login verification
   */
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  /**
   * Verify email OTP (after registration)
   * POST /auth/verify-email-otp
   */
  @Post('verify-email-otp')
  verifyEmailOtp(@Body() dto: VerifyOtpDto) {
    return this.auth.verifyEmailOtp(dto);
  }

  /**
   * Verify login OTP (after login)
   * POST /auth/verify-login-otp
   * Returns access token on success
   */
  @Post('verify-login-otp')
  verifyLoginOtp(@Body() dto: VerifyOtpDto) {
    return this.auth.verifyLoginOtp(dto);
  }

  /**
   * Resend OTP
   * POST /auth/resend-otp
   */
  @Post('resend-otp')
  resendOtp(@Body() body: { email: string }) {
    return this.auth.resendOtp(body.email);
  }

  /**
   * Logout user
   * POST /auth/logout
   */
  @Post('logout')
  @UseGuards(JwtAuthGuard)
  logout(@Req() req) {
    const userId = req.user.id;
    return this.auth.logout(userId);
  }
}
