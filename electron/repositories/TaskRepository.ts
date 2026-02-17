import db from '../database';
import { Task } from '../../src/shared/types';
import { randomUUID } from 'crypto';

export class TaskRepository {
    getByBucketId(bucketId: string): Task[] {
        const stmt = db().prepare('SELECT * FROM tasks WHERE bucket_id = ? ORDER BY "order" ASC');
        return stmt.all(bucketId) as Task[];
    }

    getById(id: string): Task | undefined {
        const stmt = db().prepare('SELECT * FROM tasks WHERE id = ?');
        return stmt.get(id) as Task | undefined;
    }

    create(bucketId: string, title: string, description?: string, priority: string = 'medium', due_date?: string): Task {
        const id = randomUUID();
        // Get max order in bucket
        const maxOrderStmt = db().prepare('SELECT MAX("order") as maxOrder FROM tasks WHERE bucket_id = ?');
        const result = maxOrderStmt.get(bucketId) as { maxOrder: number };
        const order = (result.maxOrder || 0) + 1;
        const status = 'todo'; // Default

        const stmt = db().prepare(`
      INSERT INTO tasks (id, bucket_id, title, description, status, "order", completed, priority, due_date)
      VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)
    `);
        stmt.run(id, bucketId, title, description || null, status, order, priority, due_date || null);

        return {
            id, bucket_id: bucketId, title, description,
            status: 'todo', order, completed: false,
            priority: priority as 'low' | 'medium' | 'high',
            due_date: due_date
        };
    }

    update(id: string, updates: Partial<Task>): void {
        const fields = Object.keys(updates)
            .filter(key => key !== 'id')
            .map(key => `${key} = @${key}`)
            .join(', ');

        if (fields.length === 0) return;

        const stmt = db().prepare(`UPDATE tasks SET ${fields} WHERE id = @id`);
        stmt.run({ ...updates, id });
    }

    delete(id: string): void {
        const stmt = db().prepare('DELETE FROM tasks WHERE id = ?');
        stmt.run(id);
    }

    move(taskId: string, targetBucketId: string, newOrder: number): void {
        // This is complex, requires updating order of other tasks.
        // For MVP, we'll just update bucket_id and order.
        // In a real app, we should shift other tasks.
        const stmt = db().prepare('UPDATE tasks SET bucket_id = ?, "order" = ? WHERE id = ?');
        stmt.run(targetBucketId, newOrder, taskId);
    }
}
