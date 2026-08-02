import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from './entities/category.entity.js';
import type { CategoryPublic } from '@bug-hunt/contracts';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepo: Repository<Category>,
  ) {}

  async findAll(): Promise<CategoryPublic[]> {
    const categories = await this.categoryRepo.find({
      order: { displayOrder: 'ASC', name: 'ASC' },
    });
    return categories.map((c) => this.toPublic(c));
  }

  async findById(id: string): Promise<Category | null> {
    return this.categoryRepo.findOneBy({ id });
  }

  async findBySlug(slug: string): Promise<Category | null> {
    return this.categoryRepo.findOneBy({ slug });
  }

  async create(data: {
    name: string;
    slug: string;
    description?: string;
    displayOrder?: number;
  }): Promise<CategoryPublic> {
    const existing = await this.categoryRepo.findOneBy([
      { name: data.name },
      { slug: data.slug },
    ]);
    if (existing) {
      throw new ConflictException('Category with this name or slug already exists');
    }

    const category = this.categoryRepo.create({
      name: data.name,
      slug: data.slug,
      description: data.description ?? null,
      displayOrder: data.displayOrder ?? 0,
    });

    const saved = await this.categoryRepo.save(category);
    return this.toPublic(saved);
  }

  async update(
    id: string,
    data: Partial<{ name: string; slug: string; description: string; displayOrder: number }>,
  ): Promise<CategoryPublic> {
    const category = await this.categoryRepo.findOneBy({ id });
    if (!category) {
      throw new NotFoundException('Category not found');
    }

    Object.assign(category, data);
    const saved = await this.categoryRepo.save(category);
    return this.toPublic(saved);
  }

  toPublic(category: Category): CategoryPublic {
    return {
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description,
      displayOrder: category.displayOrder,
    };
  }
}
