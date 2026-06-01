import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getRoot(): { message: string; version: string } {
    return {
      message: 'Cashflow Intelligence Platform API',
      version: '1.0.0-step1',
    };
  }
}
