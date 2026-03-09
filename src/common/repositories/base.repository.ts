export interface BaseRepository<T extends { id: string }> {
  findAll(): T[];
  findById(id: string): T | undefined;
  create(entity: T): T;
  update(id: string, partial: Partial<T>): T | undefined;
  delete(id: string): boolean;
}

export class InMemoryRepository<T extends { id: string }> implements BaseRepository<T> {
  protected readonly store = new Map<string, T>();

  findAll(): T[] {
    return Array.from(this.store.values());
  }

  findById(id: string): T | undefined {
    return this.store.get(id);
  }

  create(entity: T): T {
    this.store.set(entity.id, entity);
    return entity;
  }

  update(id: string, partial: Partial<T>): T | undefined {
    const entity = this.store.get(id);
    if (!entity) return undefined;
    // Only assign defined values to avoid overwriting with undefined
    for (const [key, value] of Object.entries(partial)) {
      if (value !== undefined) {
        (entity as Record<string, unknown>)[key] = value;
      }
    }
    return entity;
  }

  delete(id: string): boolean {
    return this.store.delete(id);
  }
}