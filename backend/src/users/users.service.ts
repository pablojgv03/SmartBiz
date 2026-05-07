import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        business: {
          select: {
            id: true, name: true, slug: true, industry: true,
            currency: true, city: true, logoUrl: true,
          },
        },
      },
    });

    if (!user) throw new NotFoundException('Usuario no encontrado');

    const { passwordHash, refreshToken, ...safeUser } = user;
    void passwordHash;
    void refreshToken;
    return safeUser;
  }

  async updateProfile(id: string, data: { firstName?: string; lastName?: string; avatar?: string }) {
    const user = await this.prisma.user.update({
      where: { id },
      data,
      select: {
        id: true, email: true, firstName: true, lastName: true,
        avatar: true, role: true, updatedAt: true,
      },
    });
    return user;
  }
}
