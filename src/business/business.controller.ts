import { Body, Controller, Get, Param, Patch, Post, Delete, Req, UseGuards } from '@nestjs/common';
import { BusinessService } from './business.service';
import { CreateBusinessDto } from './dto/create-business.dto';
import { UpdateBusinessDto } from './dto/update-business.dto';
import { JwtAuthGuard } from '../auth/jwt.guard';

@UseGuards(JwtAuthGuard)
@Controller('business')
export class BusinessController {
  constructor(private readonly businessService: BusinessService) {}

  // GET /business
  @Get()
  findAll() {
    return this.businessService.findAll();
  }

  // POST /business
  @Post()
  create(@Req() req, @Body() dto: CreateBusinessDto) {
    const userId = req.user.id; // JWT user ID
    return this.businessService.create(userId, dto);
  }

  // POST /business/user - Create business for logged-in user
  @Post('user')
  createUserBusiness(@Req() req, @Body() dto: CreateBusinessDto) {
    const userId = req.user.id;
    return this.businessService.create(userId, dto);
  }

  // GET /business/user - Get logged-in user's business
  @Get('user')
  getUserBusiness(@Req() req) {
    const userId = req.user.id;
    return this.businessService.findUserBusiness(userId);
  }

  // GET /business/my
  @Get('my')
  findMy(@Req() req) {
    const userId = req.user.id;
    return this.businessService.findMyBusinesses(userId);
  }

  // GET /business/:id
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.businessService.findOne(id);
  }

  // PATCH /business/:id
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateBusinessDto) {
    return this.businessService.update(id, dto);
  }

  // DELETE /business/:id
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.businessService.remove(id);
  }
}
