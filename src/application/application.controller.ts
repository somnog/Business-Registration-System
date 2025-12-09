import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { ApplicationService } from './application.service';
import { SubmitApplicationDto } from './dto/submit-application.dto';
import { ReviewApplicationDto } from './dto/review-application.dto';
import { JwtAuthGuard } from '../auth/jwt.guard';

@UseGuards(JwtAuthGuard)
@Controller('application')
export class ApplicationController {
  constructor(private readonly service: ApplicationService) {}

  // --------------------------------------------
  // USER → CREATE APPLICATION (simplified)
  // POST /application/user
  // --------------------------------------------
  @Post('user')
  createUserApplication(@Req() req) {
    const userId = req.user.id;
    return this.service.createUserApplication(userId);
  }

  // --------------------------------------------
  // USER → GET USER'S APPLICATION
  // GET /application/user
  // --------------------------------------------
  @Get('user')
  getUserApplication(@Req() req) {
    const userId = req.user?.id;
    const fallback = { hasApplication: false, application: null };

    try {
      return this.service.findUserApplication(userId);
    } catch (error) {
      console.error('getUserApplication failed:', error);
      return fallback;
    }
  }

  // --------------------------------------------
  // USER → SUBMIT APPLICATION
  // POST /application/submit
  // --------------------------------------------
  @Post('submit')
  submit(@Req() req, @Body() dto: SubmitApplicationDto) {
    const userId = req.user.id;
    return this.service.submit(userId, dto);
  }

  // --------------------------------------------
  // USER → GET MY APPLICATIONS
  // GET /application/my
  // --------------------------------------------
  @Get('my')
  myApplications(@Req() req) {
    const userId = req.user.id;
    return this.service.findMyApplications(userId);
  }

  // --------------------------------------------
  // ADMIN → GET ALL APPLICATIONS
  // GET /application/admin
  // --------------------------------------------
  @Get('admin')
  findAll() {
    return this.service.findAll();
  }

  // --------------------------------------------
  // ADMIN → REVIEW APPLICATION
  // PATCH /application/review/:id
  // --------------------------------------------
  @Patch('review/:id')
  review(@Param('id') id: string, @Body() dto: ReviewApplicationDto) {
    return this.service.reviewApplication(id, dto);
  }
}
