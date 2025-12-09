import { Controller, Get, Param, Patch } from '@nestjs/common';
import { AdminService } from './admin.service';

@Controller('admin')
export class AdminController {
  constructor(private readonly service: AdminService) {}

  @Get('dashboard')
  getStats() {
    return this.service.getDashboardStats();
  }

  @Get('businesses')
  getAllBusinesses() {
    return this.service.getAllBusinesses();
  }

  @Get('users')
  getAllUsers() {
    return this.service.getAllUsers();
  }

  @Patch('users/:id/activate')
  activateUser(@Param('id') id: string) {
    return this.service.activateUser(id);
  }

  @Patch('users/:id/deactivate')
  deactivateUser(@Param('id') id: string) {
    return this.service.deactivateUser(id);
  }
}
