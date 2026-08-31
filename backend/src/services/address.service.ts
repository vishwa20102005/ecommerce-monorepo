import mongoose from 'mongoose';
import { Address, IAddress } from '../models/index.js';
import { AppError } from '../utils/appError.js';
import { AddressInput } from '../validators/address.validator.js';

interface InMemoryAddress extends AddressInput {
  id: string;
  userId?: string;
  guestId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const inMemoryAddresses = new Map<string, InMemoryAddress>();

export class AddressService {
  public async getAddresses(userId?: string, guestId?: string): Promise<IAddress[]> {
    if (!userId && !guestId) throw AppError.badRequest('Either userId or guestId is required');

    if (mongoose.connection.readyState === 1) {
      const query = userId ? { userId } : { guestId };
      return Address.find(query).sort({ isDefault: -1, createdAt: -1 });
    }

    const list: InMemoryAddress[] = [];
    for (const addr of inMemoryAddresses.values()) {
      if ((userId && addr.userId === userId) || (guestId && addr.guestId === guestId)) {
        list.push(addr);
      }
    }
    return list.sort((a, b) => (b.isDefault ? 1 : 0) - (a.isDefault ? 1 : 0)) as unknown as IAddress[];
  }

  public async getAddressById(id: string, userId?: string, guestId?: string): Promise<IAddress> {
    if (mongoose.connection.readyState === 1) {
      const query: Record<string, unknown> = { _id: id };
      if (userId) query.userId = userId;
      else if (guestId) query.guestId = guestId;

      const address = await Address.findOne(query);
      if (!address) throw AppError.notFound(`Address not found: ${id}`);
      return address;
    }

    const addr = inMemoryAddresses.get(id);
    if (!addr) throw AppError.notFound(`Address not found: ${id}`);
    return addr as unknown as IAddress;
  }

  public async createAddress(input: AddressInput, userId?: string, guestId?: string): Promise<IAddress> {
    if (!userId && !guestId) throw AppError.badRequest('Either userId or guestId is required');

    if (mongoose.connection.readyState === 1) {
      const query = userId ? { userId } : { guestId };

      if (input.isDefault) {
        await Address.updateMany(query, { isDefault: false });
      } else {
        // If this is the first address, make it default automatically
        const count = await Address.countDocuments(query);
        if (count === 0) input.isDefault = true;
      }

      const address = await Address.create({
        ...input,
        userId: userId ? new mongoose.Types.ObjectId(userId) : undefined,
        guestId: userId ? undefined : guestId,
      });

      return address;
    }

    // In-memory fallback
    const id = `addr-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;

    if (input.isDefault) {
      for (const a of inMemoryAddresses.values()) {
        if ((userId && a.userId === userId) || (guestId && a.guestId === guestId)) {
          a.isDefault = false;
        }
      }
    }

    const newAddr: InMemoryAddress = {
      ...input,
      id,
      userId,
      guestId,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    inMemoryAddresses.set(id, newAddr);
    return newAddr as unknown as IAddress;
  }

  public async updateAddress(
    id: string,
    input: Partial<AddressInput>,
    userId?: string,
    guestId?: string
  ): Promise<IAddress> {
    if (mongoose.connection.readyState === 1) {
      const query: Record<string, unknown> = { _id: id };
      if (userId) query.userId = userId;
      else if (guestId) query.guestId = guestId;

      const address = await Address.findOne(query);
      if (!address) throw AppError.notFound(`Address not found: ${id}`);

      if (input.isDefault) {
        const ownerQuery = userId ? { userId } : { guestId };
        await Address.updateMany(ownerQuery, { isDefault: false });
      }

      Object.assign(address, input);
      await address.save();
      return address;
    }

    const addr = inMemoryAddresses.get(id);
    if (!addr) throw AppError.notFound(`Address not found: ${id}`);

    if (input.isDefault) {
      for (const a of inMemoryAddresses.values()) {
        if ((userId && a.userId === userId) || (guestId && a.guestId === guestId)) {
          a.isDefault = false;
        }
      }
    }

    Object.assign(addr, input, { updatedAt: new Date() });
    return addr as unknown as IAddress;
  }

  public async deleteAddress(id: string, userId?: string, guestId?: string): Promise<{ success: boolean }> {
    if (mongoose.connection.readyState === 1) {
      const query: Record<string, unknown> = { _id: id };
      if (userId) query.userId = userId;
      else if (guestId) query.guestId = guestId;

      const deleted = await Address.findOneAndDelete(query);
      if (!deleted) throw AppError.notFound(`Address not found: ${id}`);
      return { success: true };
    }

    if (!inMemoryAddresses.has(id)) throw AppError.notFound(`Address not found: ${id}`);
    inMemoryAddresses.delete(id);
    return { success: true };
  }

  public async setDefaultAddress(id: string, userId?: string, guestId?: string): Promise<IAddress> {
    return this.updateAddress(id, { isDefault: true }, userId, guestId);
  }
}

export const addressService = new AddressService();
