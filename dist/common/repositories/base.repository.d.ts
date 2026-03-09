export interface BaseRepository<T extends {
    id: string;
}> {
    findAll(): T[];
    findById(id: string): T | undefined;
    create(entity: T): T;
    update(id: string, partial: Partial<T>): T | undefined;
    delete(id: string): boolean;
}
export declare class InMemoryRepository<T extends {
    id: string;
}> implements BaseRepository<T> {
    protected readonly store: Map<string, T>;
    findAll(): T[];
    findById(id: string): T | undefined;
    create(entity: T): T;
    update(id: string, partial: Partial<T>): T | undefined;
    delete(id: string): boolean;
}
