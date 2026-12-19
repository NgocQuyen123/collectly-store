import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { UpdateStoreProfileDto } from './dto/store-profile.dto';
import {
  StoreProfile,
  StoreProfileDocument,
} from './schemas/store-profile.schema';

const DEFAULT_NAME = 'Apple';

@Injectable()
export class StoreProfileService {
  constructor(
    @InjectModel(StoreProfile.name)
    private readonly profiles: Model<StoreProfileDocument>,
  ) {}

  async get() {
    const saved = await this.profiles.findOne({ key: 'default' }).lean();
    return {
      name: saved?.name || DEFAULT_NAME,
      taxCode: saved?.taxCode ?? '',
      address: saved?.address ?? '',
      phone: saved?.phone ?? '',
      email: saved?.email ?? '',
      bankAccount: saved?.bankAccount ?? '',
      vatRate: typeof saved?.vatRate === 'number' ? saved.vatRate : null,
    };
  }

  async update(dto: UpdateStoreProfileDto) {
    await this.profiles.updateOne(
      { key: 'default' },
      { $set: dto },
      { upsert: true },
    );
    return this.get();
  }
}
