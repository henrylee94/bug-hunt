import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Tag } from './entities/tag.entity.js';
import type { TagPublic } from '@bug-hunt/contracts';

@Injectable()
export class TagsService {
  constructor(
    @InjectRepository(Tag)
    private readonly tagRepo: Repository<Tag>,
  ) {}

  async findAll(): Promise<TagPublic[]> {
    const tags = await this.tagRepo.find({ order: { name: 'ASC' } });
    return tags.map((t) => this.toPublic(t));
  }

  async findById(id: string): Promise<Tag | null> {
    return this.tagRepo.findOneBy({ id });
  }

  async findByIds(ids: string[]): Promise<Tag[]> {
    return this.tagRepo.findBy({ id: In(ids) });
  }

  async findBySlug(slug: string): Promise<Tag | null> {
    return this.tagRepo.findOneBy({ slug });
  }

  async create(data: { name: string; slug: string }): Promise<TagPublic> {
    const existing = await this.tagRepo.findOneBy([
      { name: data.name },
      { slug: data.slug },
    ]);
    if (existing) {
      throw new ConflictException('Tag with this name or slug already exists');
    }

    const tag = this.tagRepo.create({ name: data.name, slug: data.slug });
    const saved = await this.tagRepo.save(tag);
    return this.toPublic(saved);
  }

  async update(id: string, data: Partial<{ name: string; slug: string }>): Promise<TagPublic> {
    const tag = await this.tagRepo.findOneBy({ id });
    if (!tag) {
      throw new NotFoundException('Tag not found');
    }

    Object.assign(tag, data);
    const saved = await this.tagRepo.save(tag);
    return this.toPublic(saved);
  }

  async delete(id: string): Promise<void> {
    const tag = await this.tagRepo.findOneBy({ id });
    if (!tag) {
      throw new NotFoundException('Tag not found');
    }
    await this.tagRepo.remove(tag);
  }

  toPublic(tag: Tag): TagPublic {
    return {
      id: tag.id,
      name: tag.name,
      slug: tag.slug,
    };
  }
}
