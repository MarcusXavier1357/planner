import db from '../database';
import { Plan } from '../../src/shared/types';
import { randomUUID } from 'crypto';

export class PlanRepository {
    getAll(): Plan[] {
        const stmt = db().prepare('SELECT * FROM plans ORDER BY created_at DESC');
        return stmt.all() as Plan[];
    }

    getById(id: string): Plan | undefined {
        const stmt = db().prepare('SELECT * FROM plans WHERE id = ?');
        return stmt.get(id) as Plan | undefined;
    }

    create(title: string, description?: string): Plan {
        const id = randomUUID();
        const created_at = new Date().toISOString();
        const stmt = db().prepare('INSERT INTO plans (id, title, description, created_at) VALUES (?, ?, ?, ?)');
        stmt.run(id, title, description || null, created_at);
        return { id, title, description, created_at };
    }

    update(id: string, title: string, description?: string): void {
        const stmt = db().prepare('UPDATE plans SET title = ?, description = ? WHERE id = ?');
        stmt.run(title, description || null, id);
    }

    delete(id: string): void {
        const database = db();
        // Delete in order to satisfy FK: tasks (cascades to checklist_items, task_labels) -> buckets -> labels -> plan
        const bucketIds = database.prepare('SELECT id FROM buckets WHERE plan_id = ?').all(id) as { id: string }[];
        const bucketIdList = bucketIds.map(b => b.id);
        if (bucketIdList.length > 0) {
            const placeholders = bucketIdList.map(() => '?').join(',');
            database.prepare(`DELETE FROM tasks WHERE bucket_id IN (${placeholders})`).run(...bucketIdList);
        }
        database.prepare('DELETE FROM buckets WHERE plan_id = ?').run(id);
        database.prepare('DELETE FROM labels WHERE plan_id = ?').run(id);
        database.prepare('DELETE FROM plans WHERE id = ?').run(id);
    }
}
