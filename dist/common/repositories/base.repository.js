"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InMemoryRepository = void 0;
class InMemoryRepository {
    store = new Map();
    findAll() {
        return Array.from(this.store.values());
    }
    findById(id) {
        return this.store.get(id);
    }
    create(entity) {
        this.store.set(entity.id, entity);
        return entity;
    }
    update(id, partial) {
        const entity = this.store.get(id);
        if (!entity)
            return undefined;
        for (const [key, value] of Object.entries(partial)) {
            if (value !== undefined) {
                entity[key] = value;
            }
        }
        return entity;
    }
    delete(id) {
        return this.store.delete(id);
    }
}
exports.InMemoryRepository = InMemoryRepository;
//# sourceMappingURL=base.repository.js.map